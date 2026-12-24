/**
 * Hosts the in-app AI calls with the visitor's own key (D-42, D-48): OpenRouter for the assistant,
 * and the Vercel AI Gateway for the assistant and the AI Plan Score (D-72, A05). Allowed on
 * dashboard pages only; every other page keeps `connect-src 'self'`.
 */
export const AI_PROVIDER_ORIGINS = ["https://openrouter.ai", "https://ai-gateway.vercel.sh"] as const

/** The dashboard pages of both languages, which get the policy with the AI hosts. */
export const DASHBOARD_PATH = /^\/(?:en|de)\/dashboard(?:\/|$)/

/**
 * CSP without nonces, so every page stays a finished file (D-14). Project data stays in the
 * browser except for requests the user starts (D-48).
 */
function contentSecurityPolicy(connectSrc: readonly string[]): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src ${["'self'", ...connectSrc].join(" ")}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ")
}

export const SITE_POLICY = contentSecurityPolicy([])
export const DASHBOARD_POLICY = contentSecurityPolicy(AI_PROVIDER_ORIGINS)

/** The headers every answer carries, page or not, besides its content policy. */
const COMMON_HEADERS: Record<string, string> = {
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  "Strict-Transport-Security": "max-age=63072000",
}

/** The security headers of a path. A site that is not public yet (`noindex`) also keeps search engines away. */
export function securityHeaders(pathname: string, noindex: boolean): Record<string, string> {
  return {
    "Content-Security-Policy": DASHBOARD_PATH.test(pathname) ? DASHBOARD_POLICY : SITE_POLICY,
    ...COMMON_HEADERS,
    ...(noindex ? { "X-Robots-Tag": "noindex" } : {}),
  }
}
