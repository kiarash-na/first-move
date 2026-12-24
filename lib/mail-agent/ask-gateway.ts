import "@tanstack/react-start/server-only"
import type { Ai, AiOptions } from "@cloudflare/workers-types"

export interface GatewayRequest {
  /** The AI Gateway of this Worker. */
  gatewayId: string
  /** The catalogue's name, `author/model`. */
  model: string
  /** The one company that may process the request. */
  provider: string
  input: Record<string, unknown>
  signal?: AbortSignal | null
}

/**
 * Asks a model through the Worker's AI binding and its own AI Gateway (D-52, D-64): one provider
 * only, no cache, no key, and no text of a mail in the logs: Cloudflare keeps an entry with model,
 * time, tokens and costs. Zero data retention is a setting of the gateway (`docs/go-live.md`): for
 * models of the catalogue like ours, Cloudflare does not read the header that asks for it. The
 * answer comes back as the provider wrote it, with its status.
 */
export async function askGateway(ai: Ai, { gatewayId, model, provider, input, signal }: GatewayRequest): Promise<Response> {
  // Cloudflare's types know only its own list of models, and its own `AbortSignal`.
  const run = ai.run.bind(ai) as unknown as (model: string, input: Record<string, unknown>, options: Omit<AiOptions, "signal"> & { signal?: AbortSignal }) => Promise<Response>
  return run(model, input, {
    gateway: { id: gatewayId, collectLog: false, skipCache: true },
    extraHeaders: { "cf-aig-allowed-providers": provider, "cf-aig-zdr": "true" },
    returnRawResponse: true,
    ...(signal && { signal }),
  })
}
