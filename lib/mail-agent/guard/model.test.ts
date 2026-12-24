// @vitest-environment node
import { describe, expect, it } from "vitest"
import { testConfig } from "../gates/test-utils/context"
import { fakeAi } from "../test-utils/fake-ai"
import { decideAttachment, decideGuard } from "./decide"
import { decisionModel } from "./model"
import { GUARD_QUESTIONS, INTENTS, TOPICS } from "./questions"

const state = { subject: "Quick Check", body: "120 buildings on 12 ha", attachments: [], phase: "new" }
const distribution = (options: readonly string[], chosen: string) => Object.fromEntries(options.map((option) => [option, option === chosen ? 1 : 0]))

const JEV = {
  model: "jev-1.14.0",
  answers: {
    topic: { type: "choice", choice: "first_move", probabilities: { ...distribution(TOPICS, "first_move"), first_move: 0.9, off_topic: 0.1 }, confidence: 0.9 },
    intent: { type: "choice", choice: "answers", probabilities: distribution(INTENTS, "answers"), confidence: 1 },
    injection: { type: "noul", noul: 0.2 },
    harassment: { type: "noul", noul: 0.01 },
    malicious: { type: "noul", noul: 0.02 },
  },
  usage: { input_tokens: 640, output_tokens: 5 },
}

describe("decision model", () => {
  it("is the configured Jev version", () => {
    expect(decisionModel(fakeAi().ai, testConfig())).toMatchObject({ specificationVersion: "v4", modelId: "typesafe/jev-1.14.0" })
    expect(decisionModel(fakeAi().ai, testConfig({ EMAIL_AGENT_DECISION_MODEL: "typesafe/jev-1.13.0" }))).toMatchObject({ modelId: "typesafe/jev-1.13.0" })
  })

  it("asks Jev the guard's questions about the state, through the Worker's gateway: TypeSafe only, no log, no cache", async () => {
    const { ai, calls } = fakeAi(JEV)
    expect(await decideGuard(decisionModel(ai, testConfig()), state)).toEqual({
      ok: true,
      decision: { topic: "first_move", offTopic: 0.1, intent: "answers", injection: 0.2, harassment: 0.01, malicious: 0.02 },
      inputTokens: 640,
    })
    expect(calls).toHaveLength(1)
    expect(calls[0].model).toBe("typesafe/jev-1.14.0")
    expect(calls[0].input).toEqual({
      state,
      questions: {
        topic: GUARD_QUESTIONS.topic,
        intent: GUARD_QUESTIONS.intent,
        injection: { type: "noul", instructions: GUARD_QUESTIONS.injection.instructions },
        harassment: { type: "noul", instructions: GUARD_QUESTIONS.harassment.instructions },
        malicious: { type: "noul", instructions: GUARD_QUESTIONS.malicious.instructions },
      },
    })
    expect(calls[0].options).toMatchObject({
      gateway: { id: "test-gateway", collectLog: false, skipCache: true },
      extraHeaders: { "cf-aig-allowed-providers": "typesafe", "cf-aig-zdr": "true" },
      returnRawResponse: true,
    })
    expect(calls[0].options.signal).toBeInstanceOf(AbortSignal)
  })

  it("asks again after a failure that may pass, not after one that will not", async () => {
    const busy = fakeAi(503, JEV)
    expect(await decideGuard(decisionModel(busy.ai, testConfig()), state)).toMatchObject({ ok: true })
    expect(busy.calls).toHaveLength(2)
    const refused = fakeAi(400, JEV)
    expect(await decideGuard(decisionModel(refused.ai, testConfig()), state)).toEqual({ ok: false, reason: "failed" })
    expect(refused.calls).toHaveLength(1)
  }, 15_000)

  it("never takes an answer of another shape for a judgment", async () => {
    const partly = { ...JEV, answers: { ...JEV.answers, injection: undefined } }
    expect(await decideGuard(decisionModel(fakeAi(partly).ai, testConfig()), state)).toEqual({ ok: false, reason: "failed" })
    const strange = { ...JEV, answers: { ...JEV.answers, malicious: { type: "score", score: 0 } } }
    expect(await decideGuard(decisionModel(fakeAi(strange).ai, testConfig()), state)).toEqual({ ok: false, reason: "failed" })
    expect(await decideAttachment(decisionModel(fakeAi({}).ai, testConfig()), "text")).toBeNull()
  })
})
