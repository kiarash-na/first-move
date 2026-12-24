// @vitest-environment node
import type { D1Database } from "@cloudflare/workers-types"
import { describe, expect, it } from "vitest"
import { testBindings } from "../test-utils/bindings"
import { relayDeps } from "./deps"

const DB = {} as D1Database

describe("relayDeps", () => {
  it("gives no clients while the configuration is incomplete or the relay is switched off", () => {
    expect(relayDeps(testBindings(DB, { RESEND_API_KEY: undefined }))).toBeNull()
    expect(relayDeps(testBindings(DB, { EMAIL_HUMAN_RELAY_ENABLED: "false" }))).toBeNull()
  })

  it("gives the clients when the relay is on, also while the agent is off", () => {
    expect(relayDeps(testBindings(DB, { EMAIL_AGENT_ENABLED: "false" }))).toMatchObject({ config: { humanRelay: true } })
  })
})
