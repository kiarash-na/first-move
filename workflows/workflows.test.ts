// @vitest-environment node
import type { D1Database } from "@cloudflare/workers-types"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { AlertDeps } from "@/lib/mail-agent/admin/alert"
import { testEmail } from "@/lib/mail-agent/gates/test-utils/context"
import { pipelineHarness } from "@/lib/mail-agent/pipeline/test-utils/harness"
import type { MailDeps } from "@/lib/mail-agent/pipeline/types"
import { keys } from "@/lib/mail-agent/store/keys"
import { senderId } from "@/lib/mail-agent/store/sender-id"
import { testBindings } from "@/lib/mail-agent/test-utils/bindings"
import { HumanRelay } from "./human-relay"
import { InboundEmail } from "./inbound-email"
import { fakeStep } from "./test-utils/fake-step"

const live = vi.hoisted(() => ({ deps: null as MailDeps | null, relay: null as AlertDeps | null }))
vi.mock("@/lib/mail-agent/pipeline/deps", () => ({ liveDeps: () => live.deps }))
vi.mock("@/lib/mail-agent/relay/deps", () => ({ relayDeps: () => live.relay }))

const bindings = testBindings({} as D1Database)
const input = { emailId: "email-1", threadId: "thread-email-1", inboxId: "inbox-agent", origin: "webhook" as const }
const ref = { emailId: "h1", threadId: "t1", inboxId: "inbox-human" }

describe("the mail agent's workflows", () => {
  let h: ReturnType<typeof pipelineHarness>
  let run: ReturnType<typeof fakeStep>
  const event = <T,>(payload: T) => ({ payload, timestamp: new Date(h.clock.now), instanceId: "run-1" }) as never
  const inbound = () => new InboundEmail({} as never, bindings).run(event(input), run.step)
  const relay = () => new HumanRelay({} as never, bindings).run(event(ref), run.step)

  beforeEach(() => {
    vi.spyOn(console, "info").mockImplementation(() => {})
    h = pipelineHarness()
    run = fakeStep()
    live.deps = h.deps
    live.relay = h.deps
    h.fake.emails["email-1"] = testEmail({ id: "email-1" })
    h.fake.emails.h1 = testEmail({ id: "h1", to: ["human@mail.firstmove.energy"] })
  })

  it("answers an email in steps that keep ids, codes and numbers only", async () => {
    await h.consent()
    expect(await inbound()).toBe("menu")
    expect(run.attempts).toEqual(["triage", "judge", "act", "respond"])
    expect(JSON.stringify(run.results)).not.toMatch(/jane|@|Quick Check|buildings/)
  })

  it("answers a second email of the same sender when the first one is through", async () => {
    await h.consent()
    const lock = keys.lock(await senderId(h.deps.config.secrets.hash, "jane@example.org"))
    await h.store.set(lock, "first-email", { ttlMs: 60_000 })
    run = fakeStep({ onRetry: async () => void (run.delays.length === 2 && (await h.store.del(lock))) })
    expect(await inbound()).toBe("menu")
    expect(run.delays).toEqual([15_000, 15_000])
    expect(h.fake.replies).toHaveLength(1)
  })

  it("sends one reply when a step runs again after it was sent", async () => {
    await h.consent()
    const { set } = h.store
    let lost = false
    h.store.set = async (key, value, options) => {
      if (key === keys.done("email-1") && !lost) {
        lost = true
        throw new Error("the database did not answer")
      }
      return set(key, value, options)
    }
    expect(await inbound()).toBe("menu")
    expect(lost).toBe(true)
    expect(run.attempts.filter((name) => name === "respond")).toHaveLength(2)
    expect(h.fake.replies).toHaveLength(1)
  })

  it("relays an email to human@", async () => {
    expect(await relay()).toBe("relayed")
    expect(h.fake.forwarded.map((email) => email.idempotencyKey)).toEqual(["relay/h1"])
  })

  it("ends at once when the agent or the relay is switched off meanwhile", async () => {
    live.deps = null
    live.relay = null
    await expect(inbound()).rejects.toMatchObject({ name: "NonRetryableError" })
    await expect(relay()).rejects.toMatchObject({ name: "NonRetryableError" })
    expect(run.attempts).toEqual(["triage", "relay"])
  })
})
