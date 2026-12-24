import type { Ai } from "@cloudflare/workers-types"

interface RunOptions {
  gateway: { id: string }
  extraHeaders: Record<string, string>
  signal?: AbortSignal
}

/**
 * The AI binding outside a Worker, for the live tests: the same request over Cloudflare's REST
 * API, with `CLOUDFLARE_ACCOUNT_ID` and a token that may run the AI Gateway. Null without them.
 */
export function restAi({ CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token }: NodeJS.ProcessEnv): Ai | null {
  if (!account || !token) return null
  const run = async (model: string, input: Record<string, unknown>, { gateway, extraHeaders, signal }: RunOptions) => {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "cf-aig-gateway-id": gateway.id, "cf-aig-collect-log": "false", "cf-aig-skip-cache": "true", ...extraHeaders },
      body: JSON.stringify({ model, input }),
      ...(signal && { signal }),
    })
    const body = (await response.json()) as { result?: unknown }
    return Response.json(body.result ?? body, { status: response.status })
  }
  return { run } as unknown as Ai
}
