import { afterEach, describe, expect, it } from "vitest"
import { readGatewayKey } from "../gateway/key"
import { isPlausibleKey, KEYS } from "./registry"

afterEach(() => {
  KEYS.gateway.clear()
  KEYS.openrouter.clear()
  delete window.pageKept
})

describe("keys per provider", () => {
  it("shares the Gateway key with the AI Plan Score", () => {
    KEYS.gateway.set("vck_shared_key_abcdefghijklmnop1234")
    expect(readGatewayKey()).toBe("vck_shared_key_abcdefghijklmnop1234")
    expect(KEYS.gateway.masked()).toBe("…1234")
    expect(KEYS.openrouter.read()).toBeNull()
  })

  it.each(Object.entries(KEYS))("keeps the page from reloading itself while it holds a key for %s", (_name, memory) => {
    expect(window.pageKept).toBeUndefined()
    memory.set("a_key_that_only_this_tab_knows_1234")
    expect(window.pageKept).toBe(true)
  })

  it("checks the key format of each provider", () => {
    expect(isPlausibleKey.gateway("vck_abcdefghijklmnopqrstuvwxyz")).toBe(true)
    expect(isPlausibleKey.openrouter("vck_abcdefghijklmnopqrstuvwxyz")).toBe(false)
    expect(isPlausibleKey.openrouter(`sk-or-v1-${"0f".repeat(32)}`)).toBe(true)
  })
})
