import "@tanstack/react-start/server-only"
import Anthropic from "@anthropic-ai/sdk"
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod"
import type { Ai } from "@cloudflare/workers-types"
import { askGateway } from "../ask-gateway"
import type { MailAgentConfig } from "../env"
import { logEvent } from "../log"
import { addUsage, NO_USAGE, type StructuredRequest, type StructuredResult, type TextModel, type TokenUsage } from "./model"

/** Anthropic is the only processor behind the Gateway (D-64). */
const PROVIDER = "anthropic"
const TIMEOUT_MS = 60_000

/**
 * The SDK's requests, taken to the Worker's AI binding: nothing goes to an address, and there is
 * no key. The binding gets the model apart from the rest of the message.
 */
function throughBinding(ai: Ai, gatewayId: string): typeof fetch {
  return async (_, init) => {
    const { model, ...input } = JSON.parse(String(init?.body)) as Record<string, unknown> & { model: string }
    return askGateway(ai, { gatewayId, model, provider: PROVIDER, input, signal: init?.signal })
  }
}

function usageOf(message: Anthropic.Message): TokenUsage {
  const { input_tokens, output_tokens, cache_creation_input_tokens, cache_read_input_tokens } = message.usage
  return { inputTokens: input_tokens + (cache_creation_input_tokens ?? 0) + (cache_read_input_tokens ?? 0), outputTokens: output_tokens }
}

/**
 * Claude Haiku through the Worker's AI Gateway with the official SDK (D-52, D-64): structured
 * output from a Zod schema (`output_config.format`), effort `low`, no sampling parameters. The
 * stop reason is checked before the content: a refusal ends the call (the caller falls back to
 * a fixed text), a cut-off answer is tried once more with twice the tokens. Usage is returned in
 * every case, so the daily budget counts what was spent. Errors are results, never thrown.
 */
export function anthropicTextModel(ai: Ai, { gateway }: Pick<MailAgentConfig, "gateway">): TextModel {
  const model = gateway.textModel
  // Explicit values: never pick up ANTHROPIC_* variables of the host.
  const client = new Anthropic({ apiKey: "none", authToken: null, baseURL: "https://api.anthropic.com", timeout: TIMEOUT_MS, maxRetries: 2, fetch: throughBinding(ai, gateway.id) })
  return {
    modelId: model,
    async structured<T>({ system, user, schema, maxTokens }: StructuredRequest<T>): Promise<StructuredResult<T>> {
      const format = zodOutputFormat(schema)
      let usage = NO_USAGE
      let limit = maxTokens
      for (let attempt = 0; attempt < 2; attempt++) {
        let message: Anthropic.Message
        try {
          message = await client.messages.create({
            model,
            max_tokens: limit,
            system,
            messages: [{ role: "user", content: user }],
            output_config: { effort: "low", format: { type: "json_schema", schema: format.schema } },
          })
        } catch (error) {
          logEvent("text-model", { status: error instanceof Anthropic.APIError ? (error.status ?? null) : null })
          return { ok: false, reason: "failed", usage }
        }
        usage = addUsage(usage, usageOf(message))
        if (message.stop_reason === "refusal") return { ok: false, reason: "refusal", usage }
        if (message.stop_reason === "max_tokens") {
          limit *= 2
          continue
        }
        const text = message.content.map((block) => (block.type === "text" ? block.text : "")).join("")
        try {
          return { ok: true, value: format.parse(text) as T, usage }
        } catch {
          return { ok: false, reason: "invalid", usage }
        }
      }
      return { ok: false, reason: "max_tokens", usage }
    },
  }
}
