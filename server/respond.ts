import { securityHeaders } from "@/lib/http/security-headers"
import { mailEndpoint } from "./mail"
import { localeRedirect, tidyRedirect } from "./redirects"

/** A file of an older build, or a guess: a plain answer, not the 404 page. */
function missingFile(url: URL): Response | null {
  if (!url.pathname.startsWith("/assets/")) return null
  return new Response("Not Found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } })
}

/**
 * Answers what is no finished file: addresses to tidy, the mail endpoints, addresses without a
 * language, and pages that do not exist (`renderPage`). Every answer gets the security headers.
 */
export async function respond(request: Request, renderPage: (request: Request) => Response | Promise<Response>, noindex: boolean): Promise<Response> {
  const url = new URL(request.url)
  const answer = tidyRedirect(url) ?? mailEndpoint(request, url) ?? localeRedirect(request, url) ?? missingFile(url) ?? (await renderPage(request))
  const headers = new Headers(answer.headers)
  for (const [name, value] of Object.entries(securityHeaders(url.pathname, noindex))) headers.set(name, value)
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "public, max-age=0, must-revalidate")
  return new Response(answer.body, { status: answer.status, statusText: answer.statusText, headers })
}
