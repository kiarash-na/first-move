// @vitest-environment node
import type { D1Database } from "@cloudflare/workers-types"
import { describe, expect, it } from "vitest"
import { testBindings } from "../test-utils/bindings"
import { liveDeps } from "./deps"

const DB = {} as D1Database

describe("liveDeps", () => {
  it("gives nothing unless the agent is configured and switched on", () => {
    expect(liveDeps(testBindings(DB, { EMAIL_CONFIRM_SECRET: undefined }))).toBeNull()
    expect(liveDeps(testBindings(DB, { EMAIL_AGENT_ENABLED: "false" }))).toBeNull()
  })

  it("asks real models only when the setting says so", () => {
    expect(liveDeps(testBindings(DB, { EMAIL_AGENT_MODELS: undefined }))).toMatchObject({ decisionModel: { modelId: "fake/decisions" }, textModel: { modelId: "fake/text" } })
    expect(liveDeps(testBindings(DB, { EMAIL_AGENT_MODELS: "real" }))).toMatchObject({ decisionModel: { modelId: "typesafe/jev-1.14.0" }, textModel: { modelId: "anthropic/claude-haiku-5.5" } })
  })
})
