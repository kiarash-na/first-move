// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest"

afterEach(() => vi.unstubAllEnvs())

it.each([["on", true], ["", false], [undefined, false]])("reads the build's answer %s as %s", async (answer, on) => {
  vi.stubEnv("MAILBOX", answer)
  vi.resetModules()
  expect((await import("./mailbox-on")).MAILBOX_ON).toBe(on)
})
