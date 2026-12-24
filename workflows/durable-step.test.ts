// @vitest-environment node
import { describe, expect, it } from "vitest"
import { TransportError } from "@/lib/mail-agent/inbound/transport"
import { SenderBusyError } from "@/lib/mail-agent/pipeline/types"
import { TTL } from "@/lib/mail-agent/store/keys"
import { durableStep } from "./durable-step"
import { fakeStep } from "./test-utils/fake-step"

/** Work that fails with the given errors in turn, then succeeds. */
function failing(...errors: Error[]) {
  return async () => {
    const error = errors.shift()
    if (error) throw error
    return "done"
  }
}

describe("durableStep", () => {
  it("tries a busy sender again soon, and other errors later and later", async () => {
    const run = fakeStep()
    const temporary = () => new TransportError("rate_limit_exceeded")
    expect(await durableStep(run.step, "act", 6, failing(new SenderBusyError(), temporary(), temporary(), new SenderBusyError()))).toBe("done")
    expect(run.delays).toEqual([15_000, 10_000, 20_000, 30_000])
  })

  it("waits longer than the lock of a run that died", async () => {
    const run = fakeStep()
    await expect(durableStep(run.step, "act", 6, failing(...Array.from({ length: 9 }, () => new SenderBusyError())))).rejects.toBeInstanceOf(SenderBusyError)
    expect(run.delays.reduce((sum, delay) => sum + Number(delay), 0)).toBeGreaterThan(TTL.lock)
  })

  it("stops after its retries", async () => {
    const run = fakeStep()
    await expect(durableStep(run.step, "triage", 3, failing(...Array.from({ length: 9 }, () => new SenderBusyError())))).rejects.toBeInstanceOf(SenderBusyError)
    expect(run.attempts).toHaveLength(4)
  })

  it("ends the run at once when Resend refuses for good", async () => {
    const run = fakeStep()
    await expect(durableStep(run.step, "respond", 6, failing(new TransportError("validation_error")))).rejects.toMatchObject({ name: "NonRetryableError" })
    expect(run.attempts).toHaveLength(1)
  })
})
