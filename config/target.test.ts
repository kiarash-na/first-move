// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

async function targetOf(env: Record<string, string>) {
  vi.resetModules()
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
  return (await import("./target")).target
}

beforeEach(() => {
  for (const name of ["WORKERS_CI_BRANCH", "SITE_URL", "NOINDEX", "ACCESS_ISSUER", "ACCESS_AUDIENCE"]) vi.stubEnv(name, undefined)
})
afterEach(() => vi.unstubAllEnvs())

describe("the place a build is for", () => {
  it("is the public site only on main", async () => {
    expect(await targetOf({ WORKERS_CI_BRANCH: "main" })).toMatchObject({ worker: "first-move", siteUrl: "https://www.firstmove.energy", noindex: false })
  })

  it("is the closed beta everywhere else, away from search engines", async () => {
    const beta = { worker: "first-move-beta", siteUrl: "https://beta.firstmove.energy", noindex: true }
    expect(await targetOf({ WORKERS_CI_BRANCH: "claude/cloudflare-beta" })).toMatchObject(beta)
    vi.stubEnv("WORKERS_CI_BRANCH", undefined)
    expect(await targetOf({})).toMatchObject(beta)
  })

  it("never shares a database between the two", async () => {
    const live = await targetOf({ WORKERS_CI_BRANCH: "main" })
    expect((await targetOf({ WORKERS_CI_BRANCH: "x" })).database).not.toBe(live.database)
  })

  it("takes another address for a local comparison", async () => {
    expect(await targetOf({ SITE_URL: "https://www.firstmove.energy", NOINDEX: "false" })).toMatchObject({ worker: "first-move-beta", siteUrl: "https://www.firstmove.energy", noindex: false })
  })

  it("sends no email from the beta and asks no real model there", async () => {
    const { mail, secrets, cleanup } = await targetOf({})
    expect(secrets).toHaveLength(5)
    expect(mail).toMatchObject({ EMAIL_AGENT_SANDBOX: "true", EMAIL_AGENT_MODELS: "fake", EMAIL_AGENT_ADMIN_ADDRESS: "admin@example.com" })
    expect(cleanup).toBeNull()
  })

  it("starts the public site's mail agent switched off, without the test tools, and clears its records daily", async () => {
    const { mail, secrets, cleanup } = await targetOf({ WORKERS_CI_BRANCH: "main" })
    expect(secrets).toEqual([])
    expect(mail).toMatchObject({ EMAIL_AGENT_ENABLED: "false", EMAIL_HUMAN_RELAY_ENABLED: "false", EMAIL_AGENT_MODELS: "real" })
    for (const name of ["EMAIL_AGENT_SANDBOX", "ACCESS_ISSUER", "ACCESS_AUDIENCE", "EMAIL_AGENT_ADMIN_ADDRESS", "RESEND_AGENT_INBOX_ID"]) expect(mail).not.toHaveProperty(name)
    expect(cleanup).toMatch(/^\d+ \d+ \* \* \*$/)
  })
})
