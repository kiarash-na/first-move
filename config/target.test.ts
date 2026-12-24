// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

async function targetOf(env: Record<string, string>) {
  vi.resetModules()
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
  return (await import("./target")).target
}

beforeEach(() => {
  for (const name of ["WORKERS_CI_BRANCH", "SITE_URL", "NOINDEX"]) vi.stubEnv(name, undefined)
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
})
