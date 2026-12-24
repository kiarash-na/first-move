// @vitest-environment node
import { generateKeyPair } from "jose"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { accessSettings, passedAccess } from "./access"
import { ACCESS, testLogin } from "./test-utils/login"

const settings = accessSettings(ACCESS)!
let login: Awaited<ReturnType<typeof testLogin>>

beforeAll(async () => {
  login = await testLogin()
  vi.stubGlobal("fetch", async (url: string | URL) => (String(url) === "https://team.example/cdn-cgi/access/certs" ? Response.json(login.certs) : new Response(null, { status: 404 })))
})
afterAll(() => void vi.unstubAllGlobals())

const passes = (token?: string) => passedAccess(new Request("https://beta.example/outbox", { headers: token ? { "Cf-Access-Jwt-Assertion": token } : {} }), settings)

describe("the login of the sandbox", () => {
  it("lets a valid login of this application in", async () => {
    expect(await passes(await login.token())).toBe(true)
  })

  it("keeps everyone else out: no login, another application, another team, an old one, a forged one", async () => {
    expect(await passes()).toBe(false)
    expect(await passes("abc")).toBe(false)
    expect(await passes(await login.token({ audience: "another" }))).toBe(false)
    expect(await passes(await login.token({ issuer: "https://other.example" }))).toBe(false)
    expect(await passes(await login.token({ expires: "-1h" }))).toBe(false)
    expect(await passes(await login.token({ key: (await generateKeyPair("RS256")).privateKey }))).toBe(false)
  })

  it("has no settings unless both are there", () => {
    expect(accessSettings({ ...ACCESS, ACCESS_AUDIENCE: "" })).toBeNull()
    expect(accessSettings({ ACCESS_AUDIENCE: "x" })).toBeNull()
  })
})
