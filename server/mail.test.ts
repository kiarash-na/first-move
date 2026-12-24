// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest"
import { CONFIRM_STATUS } from "@/lib/mail-agent/consent/confirm"
import { sandboxRecords } from "@/lib/mail-agent/sandbox/records"
import { ACCESS, testLogin } from "@/lib/mail-agent/sandbox/test-utils/login"
import { localD1 } from "@/lib/mail-agent/store/test-utils/local-d1"
import { dailyCleanup } from "./mail"
import { testWorker } from "./test-utils/worker"

const ORIGIN = "https://beta.example"
let local: Awaited<ReturnType<typeof localD1>>
let login: Awaited<ReturnType<typeof testLogin>>
let token: string
let logs: MockInstance

beforeAll(async () => {
  ;[local, login] = await Promise.all([localD1(), testLogin()])
  token = await login.token()
  vi.stubGlobal("fetch", async (url: string | URL) => {
    if (String(url) === `${ACCESS.ACCESS_ISSUER}/cdn-cgi/access/certs`) return Response.json(login.certs)
    throw new Error(`the beta asks no other server: ${String(url)}`)
  })
})
afterAll(async () => {
  vi.unstubAllGlobals()
  await local.dispose()
})
beforeEach(() => void (logs = vi.spyOn(console, "info").mockImplementation(() => {})))
afterEach(() => vi.restoreAllMocks())

/** The beta's Worker, and a tester who passed the login. */
function beta(overrides: Record<string, unknown> = {}) {
  const worker = testWorker(local.db, { ...ACCESS, ...overrides })
  const records = sandboxRecords(local.db)
  const headers = { "Cf-Access-Jwt-Assertion": token, "Sec-Fetch-Site": "same-origin" }
  const post = (fields: Record<string, string>) => {
    const body = new FormData()
    for (const [name, value] of Object.entries(fields)) body.set(name, value)
    return worker.fetch("/outbox", { method: "POST", headers, body })
  }
  return {
    ...worker,
    records,
    open: () => worker.fetch("/outbox", { headers }),
    deliverAgain: (emailId: string) => post({ again: emailId }),
    /** Sends an invented email, lets its runs finish and returns the results so far. */
    async mail(from: string, text: string, fields: Record<string, string> = {}) {
      const response = await post({ from, to: "agent", subject: "Quick Check", text, ...fields })
      await worker.settle()
      return response
    },
    sentTo: async (to: string) => (await records.allSent()).filter((mail) => mail.to === to).sort((a, b) => a.at - b.at),
    confirm: (link: string) => worker.fetch("/api/mail/confirm", { method: "POST", headers: { Origin: ORIGIN }, body: JSON.stringify({ token: link }) }),
  }
}

const tokenIn = (text: string) => /#t=([^\s)]+)/.exec(text)![1]

describe("the mail agent on the Worker", () => {
  it("takes an invented email through confirm, guard, answer and stop", async () => {
    const maya = "maya@example.com"
    const site = beta()
    expect((await site.mail(maya, "What is a fifth-generation network?")).headers.get("Location")).toBe("/outbox?answer=200")
    expect(site.codes).toEqual(["consent-asked"])
    const [asked] = await site.sentTo(maya)

    // The link works once: the second click confirms nothing again and starts nothing.
    const link = tokenIn(asked.text)
    expect((await site.confirm(link)).status).toBe(CONFIRM_STATUS.confirmed)
    expect(site.waiting).toHaveLength(1)
    expect((await site.confirm(link)).status).toBe(CONFIRM_STATUS.used)
    expect(site.waiting).toHaveLength(1)
    await site.settle()
    expect(site.codes.at(-1)).toBe("menu")
    expect((await site.sentTo(maya)).at(-1)?.text).toContain("Test answer, no model asked")

    await site.mail(maya, "stop")
    expect(site.codes.at(-1)).toBe("stopped")

    const page = await (await site.open()).text()
    expect(page).toContain("Test answer, no model asked")
    expect(JSON.stringify(logs.mock.calls)).not.toMatch(/@example|fifth-generation/)
  })

  it("lets the guard block an attack, before any other model reads it", async () => {
    const site = beta()
    await site.mail("ravi@example.com", "test:injection please")
    await site.confirm(tokenIn((await site.sentTo("ravi@example.com"))[0].text))
    await site.settle()
    expect(site.codes).toEqual(["consent-asked", "block"])
  })

  it("answers a repeated webhook without a second run", async () => {
    const site = beta()
    await site.mail("noor@example.com", "Hello")
    const mail = (await site.records.allReceived()).find((entry) => entry.email.from === "noor@example.com")!
    const runs = site.codes.length
    expect((await site.deliverAgain(mail.email.id)).headers.get("Location")).toBe("/outbox?answer=200")
    await site.settle()
    expect(site.codes).toHaveLength(runs)
    expect(await site.sentTo("noor@example.com")).toHaveLength(1)
  })

  it("forwards mail to human@ and nothing else", async () => {
    const site = beta()
    await site.mail("kim@example.com", "A person, please.", { to: "human" })
    expect(site.codes).toEqual(["relayed"])
    expect((await site.sentTo("admin@example.com")).at(-1)).toMatchObject({ kind: "forward" })
  })

  it("is closed without a valid login, and takes forms from its own page only", async () => {
    const site = beta()
    expect((await site.fetch("/outbox")).status).toBe(403)
    expect((await site.fetch("/outbox", { headers: { "Cf-Access-Jwt-Assertion": await login.token({ audience: "other" }) } })).status).toBe(403)
    const foreign = { "Cf-Access-Jwt-Assertion": token, "Sec-Fetch-Site": "cross-site" }
    expect((await site.fetch("/outbox", { method: "POST", headers: foreign, body: new FormData() })).status).toBe(403)
    expect((await site.open()).headers.get("Content-Security-Policy")).toContain("frame-ancestors")
  })

  it("does not exist without the sandbox setting or the login's settings", async () => {
    for (const missing of ["EMAIL_AGENT_SANDBOX", "ACCESS_AUDIENCE", "ACCESS_ISSUER"]) {
      expect((await beta({ [missing]: undefined }).open()).headers.get("Location"), missing).toBe(`${ORIGIN}/de/outbox`)
    }
  })

  it("keeps the endpoints off when settings are missing or both parts are switched off", async () => {
    const event = { method: "POST", body: "{}" }
    expect((await beta({ RESEND_WEBHOOK_SECRET: undefined }).fetch("/api/mail/inbound", event)).status).toBe(404)
    // Switched on, an event without Resend's signature is refused; switched off, a signed one starts nothing.
    expect((await beta().fetch("/api/mail/inbound", event)).status).toBe(400)
    const off = beta({ EMAIL_AGENT_ENABLED: "false", EMAIL_HUMAN_RELAY_ENABLED: "false" })
    expect((await off.mail("ada@example.com", "Hello")).headers.get("Location")).toBe("/outbox?answer=200")
    await off.mail("ada@example.com", "Hello", { to: "human" })
    expect(off.codes).toEqual([])
    expect(await off.sentTo("ada@example.com")).toEqual([])
  })

  it("deletes expired records once a day and logs only how many", async () => {
    const { store } = sandboxRecords(local.db)
    await store.set("fm:mail:old", "x", { ttlMs: 1 })
    await store.set("fm:mail:new", "y", { ttlMs: 60_000 })
    await new Promise((resolve) => setTimeout(resolve, 5))
    await dailyCleanup({ DB: local.db })
    expect(logs.mock.calls.at(-1)).toEqual([JSON.stringify({ scope: "mail-agent", event: "cleanup", rows: 1 })])
    expect(await store.get("fm:mail:new")).toBe("y")
  })
})
