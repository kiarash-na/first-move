const ENDPOINTS: readonly string[] = ["/api/mail/inbound", "/api/mail/confirm"]

/**
 * The mail endpoints. The mail agent is not connected on Cloudflare yet, so they answer as they do
 * without their settings: POST only, and nothing to see.
 */
export function mailEndpoint(request: Request, url: URL): Response | null {
  if (!ENDPOINTS.includes(url.pathname)) return null
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } })
  return new Response(null, { status: 404 })
}
