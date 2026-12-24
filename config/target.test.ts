// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

async function targetOf(env: Record<string, string>) {
  vi.resetModules()
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
  return (await import("./target")).target
}

beforeEach(() => {
  for (const name of ["WORKERS_CI_BRANCH", "SITE_URL", "NOINDEX", "ACCESS_ISSUER", "ACCESS_AUDIENCE", "MAILBOX"]) vi.stubEnv(name, undefined)
})
afterEach(() => vi.unstubAllEnvs())

describe("the place a build is for", () => {
  it("is the public site only on main", async () => {
    expect(await targetOf({ WORKERS_CI_BRANCH: "main" })).toEqual({ worker: "first-move", siteUrl: "https://www.firstmove.energy", noindex: false, mailbox: null })
  })

  it("is the closed beta everywhere else, away from search engines and otherwise the same", async () => {
    const beta = { worker: "first-move-beta", siteUrl: "https://beta.firstmove.energy", noindex: true, mailbox: null }
    expect(await targetOf({ WORKERS_CI_BRANCH: "claude/cloudflare-beta" })).toEqual(beta)
    vi.stubEnv("WORKERS_CI_BRANCH", undefined)
    expect(await targetOf({})).toEqual(beta)
  })

  it("takes another address for a local comparison", async () => {
    expect(await targetOf({ SITE_URL: "https://www.firstmove.energy", NOINDEX: "false" })).toMatchObject({ worker: "first-move-beta", siteUrl: "https://www.firstmove.energy", noindex: false })
  })
})

describe("the mailboxes, once they are switched on", () => {
  const mailboxOf = async (env: Record<string, string> = {}) => (await targetOf({ MAILBOX: "on", ...env })).mailbox!

  it("never share a database between the beta and the public site", async () => {
    const live = await mailboxOf({ WORKERS_CI_BRANCH: "main" })
    expect((await mailboxOf({ WORKERS_CI_BRANCH: "x" })).database).not.toBe(live.database)
  })

  it("send no email from the beta and ask no real model there", async () => {
    const { settings, secrets, cleanup } = await mailboxOf()
    expect(secrets).toHaveLength(5)
    expect(settings).toMatchObject({ EMAIL_AGENT_SANDBOX: "true", EMAIL_AGENT_MODELS: "fake", EMAIL_AGENT_ADMIN_ADDRESS: "admin@example.com" })
    expect(cleanup).toBeNull()
  })

  it("start switched off on the public site, without the test tools, and clear their records daily", async () => {
    const { settings, secrets, cleanup } = await mailboxOf({ WORKERS_CI_BRANCH: "main" })
    expect(secrets).toEqual([])
    expect(settings).toMatchObject({ EMAIL_AGENT_ENABLED: "false", EMAIL_HUMAN_RELAY_ENABLED: "false", EMAIL_AGENT_MODELS: "real" })
    for (const name of ["EMAIL_AGENT_SANDBOX", "ACCESS_ISSUER", "ACCESS_AUDIENCE", "EMAIL_AGENT_ADMIN_ADDRESS", "RESEND_AGENT_INBOX_ID"]) expect(settings).not.toHaveProperty(name)
    expect(cleanup).toMatch(/^\d+ \d+ \* \* \*$/)
  })
})
