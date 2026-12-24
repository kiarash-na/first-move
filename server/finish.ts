import type { ExecutionContext } from "@cloudflare/workers-types"

/**
 * Lets the mail endpoints finish when the caller hangs up. Cloudflare stops the work of a request
 * nobody waits for, in the middle: a confirm link would be used up without the consent it gave.
 */
export function finish(request: Request, answer: Promise<Response>, ctx: Pick<ExecutionContext, "waitUntil">): Promise<Response> {
  if (new URL(request.url).pathname.startsWith("/api/mail/")) ctx.waitUntil(answer.catch(() => {}))
  return answer
}
