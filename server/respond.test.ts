// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import { securityHeaders } from "@/lib/http/security-headers"
import { respond } from "./respond"
import { testWorker } from "./test-utils/worker"

const page = vi.fn(async () => new Response("<html>", { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }))
const env = (noindex: boolean) => ({ SITE_URL: "https://site.example", NOINDEX: String(noindex) })
const ask = (path: string, noindex = false, init?: RequestInit) => respond(new Request(`https://site.example${path}`, init), page, env(noindex))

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

  it("has no mail endpoints while the mailboxes are inactive", async () => {
    page.mockClear()
    for (const path of ["/api/mail/inbound", "/api/mail/confirm", "/api/mail/other"]) {
      expect((await ask(path)).status, path).toBe(404)
      expect((await ask(path, false, { method: "POST", body: "{}" })).status, path).toBe(404)
    }
    expect(page).not.toHaveBeenCalled()
  })

  it("keeps them off without the mail agent's settings when it is built in: POST only, and no word more", async () => {
    const worker = testWorker(undefined, { RESEND_API_KEY: undefined, EMAIL_AGENT_HASH_SECRET: undefined })
    for (const path of ["/api/mail/inbound", "/api/mail/confirm"]) {
      expect((await worker.fetch(path)).status, path).toBe(405)
      const posted = await worker.fetch(path, { method: "POST", body: "{}" })
      expect(posted.status, path).toBe(404)
      expect(await posted.text(), path).toBe("")
    }
  })

  it("has no outbox on the public site: the address is like any other", async () => {
    expect((await ask("/outbox")).headers.get("Location")).toBe("https://site.example/de/outbox")
  })
})
