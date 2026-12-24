// @vitest-environment node
import { describe, expect, it } from "vitest"
import { isEnabled, readMailAgentEnv } from "./env"

const key = (fill: string) => Buffer.alloc(32, fill).toString("base64")

const COMPLETE = {
  SITE_URL: "https://firstmove.energy/",
  EMAIL_AGENT_ENABLED: "true",
  EMAIL_AGENT_ADDRESS: "Agent@mail.firstmove.energy",
  EMAIL_AGENT_ADMIN_ADDRESS: "owner@example.com",
  RESEND_API_KEY: "re_test_123",
  RESEND_WEBHOOK_SECRET: "whsec_c2VjcmV0",
  RESEND_AGENT_INBOX_ID: "inbox_1",
  AI_GATEWAY_ID: "gateway-1",
  EMAIL_AGENT_HASH_SECRET: key("a"),
  EMAIL_AGENT_STATE_KEY: key("b"),
  EMAIL_CONFIRM_SECRET: key("c"),
}

describe("readMailAgentEnv", () => {
  it("is ready when switched on and complete, with defaults for limits and models", () => {
    const env = readMailAgentEnv(COMPLETE)
    expect(env.status).toBe("ready")
    if (env.status !== "ready") return
    expect(env.config.siteUrl).toBe("https://firstmove.energy")
    expect(env.config.addresses.agent).toBe("agent@mail.firstmove.energy")
    expect(env.config.limits).toEqual({ dailyBudgetUsd: 2, senderPerHour: 10, senderPerDay: 30, globalPerDay: 500 })
    expect(env.config.gateway).toMatchObject({ id: "gateway-1", decisionModel: "typesafe/jev-1.14.0", textModel: "anthropic/claude-haiku-5.5" })
    expect(env.config.secrets.hash).toHaveLength(32)
    expect(env.config.secrets.hash).not.toEqual(env.config.secrets.state)
  })

  it("asks no real model and sends real mail unless told otherwise", () => {
    expect(readMailAgentEnv(COMPLETE)).toMatchObject({ config: { models: "fake", sandbox: false } })
    expect(readMailAgentEnv({ ...COMPLETE, EMAIL_AGENT_MODELS: "real", EMAIL_AGENT_SANDBOX: "true" })).toMatchObject({ config: { models: "real", sandbox: true } })
  })

  it("ignores what is no text, such as the database", () => {
    expect(readMailAgentEnv({ ...COMPLETE, DB: {}, AI: {} }).status).toBe("ready")
    expect(readMailAgentEnv({ ...COMPLETE, RESEND_API_KEY: {} })).toMatchObject({ status: "incomplete", missing: ["RESEND_API_KEY"] })
  })

  it("is incomplete and lists missing names", () => {
    const { RESEND_API_KEY, EMAIL_CONFIRM_SECRET, ...rest } = COMPLETE
    expect(RESEND_API_KEY && EMAIL_CONFIRM_SECRET).toBeTruthy()
    expect(readMailAgentEnv({ ...rest, AI_GATEWAY_ID: "  " })).toEqual({
      status: "incomplete",
      enabled: true,
      missing: ["RESEND_API_KEY", "AI_GATEWAY_ID", "EMAIL_CONFIRM_SECRET"],
      invalid: [],
    })
  })

  it.each([
    ["a secret of 31 bytes", { EMAIL_AGENT_HASH_SECRET: Buffer.alloc(31, 1).toString("base64") }, "EMAIL_AGENT_HASH_SECRET"],
    ["a secret of 33 bytes", { EMAIL_AGENT_STATE_KEY: Buffer.alloc(33, 1).toString("base64") }, "EMAIL_AGENT_STATE_KEY"],
    ["a secret that is not base64", { EMAIL_CONFIRM_SECRET: "x".repeat(43) + "!" }, "EMAIL_CONFIRM_SECRET"],
    ["a bad address", { EMAIL_AGENT_ADMIN_ADDRESS: "owner" }, "EMAIL_AGENT_ADMIN_ADDRESS"],
    ["a Resend key of another kind", { RESEND_API_KEY: "sk_123" }, "RESEND_API_KEY"],
    ["a kind of model it does not know", { EMAIL_AGENT_MODELS: "reel" }, "EMAIL_AGENT_MODELS"],
    ["a negative limit", { EMAIL_AGENT_SENDER_PER_DAY: "-1" }, "EMAIL_AGENT_SENDER_PER_DAY"],
    ["a model without provider", { EMAIL_AGENT_TEXT_MODEL: "claude-haiku-5-5" }, "EMAIL_AGENT_TEXT_MODEL"],
  ])("is incomplete on %s, naming the variable and never its value", (_, change, name) => {
    const env = readMailAgentEnv({ ...COMPLETE, ...change })
    expect(env).toEqual({ status: "incomplete", enabled: true, missing: [], invalid: [name] })
    expect(JSON.stringify(env)).not.toContain(Object.values(change)[0])
  })

  it("keeps the human@ relay off unless its own switch is on", () => {
    const off = readMailAgentEnv(COMPLETE)
    expect(off.status === "ready" && off.config.humanRelay).toBe(false)
    const on = readMailAgentEnv({ ...COMPLETE, EMAIL_AGENT_ENABLED: "false", EMAIL_HUMAN_RELAY_ENABLED: "true" })
    expect(on).toMatchObject({ status: "disabled", config: { humanRelay: true } })
  })

  it("is disabled unless switched on, with the config so signatures can still be checked", () => {
    const env = readMailAgentEnv({ ...COMPLETE, EMAIL_AGENT_ENABLED: "false" })
    expect(env.status).toBe("disabled")
    expect(env.status === "disabled" && env.config.resend.webhookSecret).toBe("whsec_c2VjcmV0")
    expect(readMailAgentEnv({})).toMatchObject({ status: "incomplete", enabled: false, missing: expect.arrayContaining(["SITE_URL", "RESEND_API_KEY"]) })
  })
})

describe("isEnabled", () => {
  it.each([
    ["true", true],
    ["TRUE ", true],
    ["1", true],
    ["false", false],
    ["yes", false],
    ["", false],
    [undefined, false],
  ])("%s → %s", (value, expected) => {
    expect(isEnabled({ EMAIL_AGENT_ENABLED: value })).toBe(expected)
  })
})
