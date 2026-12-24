// @vitest-environment node
import type { D1Database } from "@cloudflare/workers-types"
import { describe, expect, it, vi } from "vitest"
import { securityHeaders } from "@/lib/http/security-headers"
import type { Env } from "./env"
import { respond } from "./respond"

const page = vi.fn(async () => new Response("<html>", { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }))
const context = (noindex: boolean) => ({ env: { DB: {} as D1Database, AI: {}, SITE_URL: "https://site.example", NOINDEX: String(noindex) } as unknown as Env, runs: {} as never })
const ask = (path: string, noindex = false) => respond(new Request(`https://site.example${path}`), page, context(noindex))

describe("the Worker's own answers", () => {
  it("renders the page of an address no file has, with the headers of its path", async () => {
    const response = await ask("/en/dashboard/nope")
    expect(response.status).toBe(404)
    expect(await response.text()).toBe("<html>")
    expect(Object.fromEntries(response.headers)).toMatchObject(
      Object.fromEntries(Object.entries(securityHeaders("/en/dashboard/nope", false)).map(([name, value]) => [name.toLowerCase(), value])),
    )
  })

  it.each(["/en/docs^", "/en/docs%5E", "/en/docs/quick%5echeck"])("renders the missing page for %s, which the router would redirect to itself", async (path) => {
    page.mockClear()
    expect((await ask(path)).status).toBe(404)
    const [[asked]] = page.mock.calls as unknown as [[Request]]
    expect(new URL(asked.url).pathname).toMatch(/^\/en\/docs(\/quick)?_(check)?$/)
  })

  it("redirects without rendering, with the same headers", async () => {
    page.mockClear()
    const response = await ask("/", true)
    expect(response.status).toBe(307)
    expect(response.headers.get("Location")).toBe("https://site.example/de")
    expect(response.headers.get("X-Frame-Options")).toBe("DENY")
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex")
    expect(page).not.toHaveBeenCalled()
  })

  it("answers a missing hashed file in plain text and never lets it be kept", async () => {
    const response = await ask("/assets/old-abc.js")
    expect(response.status).toBe(404)
    expect(response.headers.get("Content-Type")).toMatch(/^text\/plain/)
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=0, must-revalidate")
  })

  it("keeps the mail endpoints off without the mail agent's settings: POST only, and no word more", async () => {
    for (const path of ["/api/mail/inbound", "/api/mail/confirm"]) {
      expect((await ask(path)).status, path).toBe(405)
      const posted = await respond(new Request(`https://site.example${path}`, { method: "POST", body: "{}" }), page, context(false))
      expect(posted.status, path).toBe(404)
      expect(await posted.text(), path).toBe("")
    }
  })

  it("has no outbox on the public site: the address is like any other", async () => {
    expect((await ask("/outbox")).headers.get("Location")).toBe("https://site.example/de/outbox")
  })
})
