// @vitest-environment node
import { describe, expect, it } from "vitest"
import { AI_PROVIDER_ORIGINS, securityHeaders } from "./security-headers"

const policyOf = (path: string) => securityHeaders(path, false)["Content-Security-Policy"]
const connectSrc = (csp: string) => csp.split("; ").find((d) => d.startsWith("connect-src ")) ?? ""

const PROVIDERS = `connect-src 'self' ${AI_PROVIDER_ORIGINS.join(" ")}`

describe("security headers (D-14)", () => {
  it("sends a CSP without nonces that keeps data in the browser", () => {
    const csp = policyOf("/en")
    expect(csp).toContain("default-src 'self'")
    expect(connectSrc(csp)).toBe("connect-src 'self'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("upgrade-insecure-requests")
    expect(csp).not.toContain("nonce-")
  })

  it("sets the same policies beside it on every path, as the site had them before the move", () => {
    for (const path of ["/en", "/de/dashboard", "/api/mail/inbound"]) {
      expect(securityHeaders(path, false), path).toMatchObject({
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=(), browsing-topics=()",
        "Strict-Transport-Security": "max-age=63072000",
      })
    }
  })

  it("keeps search engines away only from a site that is not public yet", () => {
    expect(securityHeaders("/en", true)["X-Robots-Tag"]).toBe("noindex")
    expect(securityHeaders("/en", false)).not.toHaveProperty("X-Robots-Tag")
  })
})

describe("CSP split for the in-app assistant (D-48)", () => {
  it.each([
    ["/", "connect-src 'self'"],
    ["/en", "connect-src 'self'"],
    ["/en/docs", "connect-src 'self'"],
    ["/de/privacy", "connect-src 'self'"],
    ["/en/dashboards", "connect-src 'self'"],
    ["/api/mail/inbound", "connect-src 'self'"],
    ["/en/dashboard", PROVIDERS],
    ["/en/dashboard/", PROVIDERS],
    ["/de/dashboard/quick-check/area", PROVIDERS],
    ["/en/dashboard/connect/openrouter", PROVIDERS],
  ])("%s gets %s", (path, expected) => {
    expect(connectSrc(policyOf(path))).toBe(expected)
  })

  it("changes nothing but connect-src between the two policies", () => {
    const strip = (csp: string) => csp.split("; ").filter((d) => !d.startsWith("connect-src ")).join("; ")
    expect(strip(policyOf("/en/dashboard"))).toBe(strip(policyOf("/en")))
  })

  it("allows exactly the hosts the assistant and the AI Plan Score call (A05)", () => {
    // The assistant's providers (lib/assistant/openrouter/client.ts, lib/assistant/gateway/client.ts).
    expect([...AI_PROVIDER_ORIGINS]).toEqual(["https://openrouter.ai", "https://ai-gateway.vercel.sh"])
    expect(policyOf("/en/dashboard")).not.toContain("anthropic.com")
  })
})
