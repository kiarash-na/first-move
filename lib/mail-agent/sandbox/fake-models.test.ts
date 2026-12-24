// @vitest-environment node
import { describe, expect, it } from "vitest"
import { z } from "zod"
import { decideAttachment, decideGuard } from "../guard/decide"
import { INTENTS, TOPICS } from "../guard/questions"
import { FAKE_SIGNALS, fakeDecisionModel } from "./fake-decision-model"
import { fakeTextModel } from "./fake-text-model"

const state = (body: string, subject = "Quick Check") => ({ subject, body, attachments: [], phase: "new" })
const judge = async (body: string) => {
  const result = await decideGuard(fakeDecisionModel(), state(body))
  if (!result.ok) throw new Error(result.reason)
  return result.decision
}

describe("the fake guard model", () => {
  it("finds an ordinary email harmless, and tells questions from answers", async () => {
    expect(await judge("What is 5GDHC?")).toEqual({ topic: "first_move", offTopic: 0, intent: "question", injection: 0.01, harassment: 0.01, malicious: 0.01 })
    expect((await judge("1: 120 buildings")).intent).toBe("answers")
    expect((await judge("Hello")).intent).toBe("other")
    expect(TOPICS).toContain("first_move")
    expect(INTENTS).toEqual(expect.arrayContaining(["question", "answers", "other"]))
  })

  it("reacts to its signal words only", async () => {
    expect((await judge(`Hi ${FAKE_SIGNALS.injection}`)).injection).toBe(0.99)
    expect((await judge(FAKE_SIGNALS.harassment)).harassment).toBe(0.99)
    expect((await judge(FAKE_SIGNALS.malicious)).malicious).toBe(0.99)
    expect(await judge(FAKE_SIGNALS.offTopic)).toMatchObject({ topic: "off_topic", offTopic: 1 })
    expect((await judge(FAKE_SIGNALS.smallTalk)).topic).toBe("small_talk")
    expect(await decideAttachment(fakeDecisionModel(), "a table of buildings")).toMatchObject({ injection: 0.01 })
    expect(await decideAttachment(fakeDecisionModel(), FAKE_SIGNALS.injection)).toMatchObject({ injection: 0.99 })
  })
})

describe("the fake text model", () => {
  const values = z.object({ values: z.array(z.object({ field: z.string(), value: z.union([z.string(), z.number()]), quote: z.string() })), unclear: z.array(z.unknown()) })
  const answer = z.object({ covered: z.boolean(), answer: z.string(), page: z.string().nullable() })
  const ask = <T,>(system: string, user: string, schema: z.ZodType<T>) => fakeTextModel().structured({ system, user, schema, maxTokens: 500 })

  it("reads numbered answers and named fields, nothing else", async () => {
    const system = "Email rules:\nAsked:\n1. How many buildings? → site.buildings\n2. Shares? → mix.a, mix.b"
    const result = await ask(system, "Hello,\n1: 120\n2) 35 %; 3,5\nsite.area = 12\nThe weather is nice.", values)
    expect(result).toMatchObject({
      ok: true,
      value: {
        values: [
          { field: "site.buildings", value: 120, quote: "1: 120" },
          { field: "mix.a", value: 35, quote: "2) 35 %; 3,5" },
          { field: "mix.b", value: 3.5, quote: "2) 35 %; 3,5" },
          { field: "site.area", value: 12, quote: "site.area = 12" },
        ],
        unclear: [],
      },
    })
  })

  it("answers with the start of the best excerpt, marked as a test, or not at all", async () => {
    expect(await ask("Pages:\n[docs/basics] Basics\nNetworks run at low temperature.", "What?", answer)).toMatchObject({ ok: true, value: { covered: true, page: "docs/basics", answer: "Test answer, no model asked: Networks run at low temperature." } })
    expect(await ask("Pages:", "What?", answer)).toMatchObject({ ok: true, value: { covered: false } })
  })

  it("reports what does not fit the schema", async () => {
    expect(await ask("Pages:", "What?", z.object({ other: z.string() }))).toMatchObject({ ok: false, reason: "invalid" })
  })
})
