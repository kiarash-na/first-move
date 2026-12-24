// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import { z } from "zod"
import { testConfig } from "../gates/test-utils/context"
import { fakeAi } from "../test-utils/fake-ai"
import { anthropicTextModel } from "./anthropic"

const SCHEMA = z.strictObject({ answer: z.string().max(50) })

function message(overrides: Record<string, unknown> = {}) {
  return {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "text-model",
    content: [{ type: "text", text: JSON.stringify({ answer: "Fifth-generation networks run at low temperature." }) }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 1200, output_tokens: 80, cache_read_input_tokens: 100, cache_creation_input_tokens: 0 },
    ...overrides,
  }
}

const model = ({ ai }: ReturnType<typeof fakeAi>) => anthropicTextModel(ai, testConfig({ EMAIL_AGENT_TEXT_MODEL: "anthropic/text-model" }))
const request = { system: "You answer.", user: "What is 5GDHC?", schema: SCHEMA, maxTokens: 500 }

describe("anthropicTextModel (D-64)", () => {
  it("sends the Messages API's request through the Worker's gateway: structured output, low effort, Anthropic only, no sampling", async () => {
    const fake = fakeAi(message())
    const result = await model(fake).structured(request)
    expect(result).toEqual({ ok: true, value: { answer: "Fifth-generation networks run at low temperature." }, usage: { inputTokens: 1300, outputTokens: 80 } })
    const [sent] = fake.calls
    expect(sent.model).toBe("anthropic/text-model")
    // Exactly these fields: the gateway refuses one that the model does not know.
    expect(sent.input).toEqual({
      max_tokens: 500,
      system: "You answer.",
      messages: [{ role: "user", content: "What is 5GDHC?" }],
      output_config: { effort: "low", format: { type: "json_schema", schema: expect.objectContaining({ type: "object", required: ["answer"] }) } },
    })
    expect(sent.options).toMatchObject({
      gateway: { id: "test-gateway", collectLog: false, skipCache: true },
      extraHeaders: { "cf-aig-allowed-providers": "anthropic", "cf-aig-zdr": "true" },
      returnRawResponse: true,
    })
  })

  it("tries a cut-off answer once more with twice the tokens, and counts both calls", async () => {
    const fake = fakeAi(message({ stop_reason: "max_tokens", content: [{ type: "text", text: '{"answer":"Fif' }] }), message())
    const result = await model(fake).structured(request)
    expect(result.ok).toBe(true)
    expect(fake.calls.map((sent) => sent.input.max_tokens)).toEqual([500, 1000])
    expect(result.usage).toEqual({ inputTokens: 2600, outputTokens: 160 })
  })

  it("gives up after the second cut-off", async () => {
    const cut = message({ stop_reason: "max_tokens", content: [{ type: "text", text: "{" }] })
    expect(await model(fakeAi(cut, cut)).structured(request)).toMatchObject({ ok: false, reason: "max_tokens" })
  })

  it("reports a refusal without reading the content", async () => {
    const fake = fakeAi(message({ stop_reason: "refusal", content: [] }))
    expect(await model(fake).structured(request)).toEqual({ ok: false, reason: "refusal", usage: { inputTokens: 1300, outputTokens: 80 } })
  })

  it("reports output that breaks the schema as invalid", async () => {
    const fake = fakeAi(message({ content: [{ type: "text", text: JSON.stringify({ answer: "x".repeat(60) }) }] }))
    expect(await model(fake).structured(request)).toMatchObject({ ok: false, reason: "invalid" })
  })

  it("reports a failure after the SDK's retries, without throwing, and logs its status only", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {})
    const fake = fakeAi(400)
    expect(await model(fake).structured(request)).toEqual({ ok: false, reason: "failed", usage: { inputTokens: 0, outputTokens: 0 } })
    expect(log.mock.calls).toEqual([[JSON.stringify({ scope: "mail-agent", event: "text-model", status: 400 })]])
  })
})
