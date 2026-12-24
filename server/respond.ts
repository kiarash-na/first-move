import { securityHeaders } from "@/lib/http/security-headers"
import type { Context } from "./env"
import { mailEndpoint, outbox } from "./mail"
import { localeRedirect, tidyRedirect, withoutCaret } from "./redirects"

/** A file of an older build, or a guess: a plain answer, not the 404 page. */
function missingFile(url: URL): Response | null {
  if (!url.pathname.startsWith("/assets/")) return null
  return new Response("Not Found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } })
}

/**
 * Answers what is no finished file: addresses to tidy, the mail endpoints, addresses without a
 * language, and pages that do not exist (`renderPage`). Every answer gets the security headers;
 * its own content policy, when it brings one, applies on top of the site's.
 */
export async function respond(request: Request, renderPage: (request: Request) => Response | Promise<Response>, context: Context): Promise<Response> {
  const url = new URL(request.url)
  const answer =
    tidyRedirect(url) ??
    (await mailEndpoint(request, url, context)) ??
    (await outbox(request, url, context)) ??
    localeRedirect(request, url) ??
    missingFile(url) ??
    (await renderPage(withoutCaret(request, url)))
  const headers = new Headers(answer.headers)
  const policy = answer.headers.get("Content-Security-Policy")
  for (const [name, value] of Object.entries(securityHeaders(url.pathname, context.env.NOINDEX === "true"))) headers.set(name, value)
  if (policy) headers.append("Content-Security-Policy", policy)
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "public, max-age=0, must-revalidate")
  return new Response(answer.body, { status: answer.status, statusText: answer.statusText, headers })
}
