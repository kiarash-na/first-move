// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { OPERATOR } from "@/lib/legal/operator"
import { testConfig, testEmail } from "../gates/test-utils/context"
import { ALREADY_SENT } from "../inbound/transport"
import { localD1 } from "../store/test-utils/local-d1"
import { sandboxRecords } from "./records"
import { HUMAN_INBOX, sandboxTransport } from "./transport"

const config = testConfig()
let local: Awaited<ReturnType<typeof localD1>>
beforeAll(async () => void (local = await localD1()))
afterAll(() => local.dispose())

describe("the sandbox's mail transport", () => {
  it("fetches an invented email and its files, up to the caller's limit", async () => {
    const records = sandboxRecords(local.db)
    const email = testEmail({ id: "in-1" })
    await records.receive({ at: 1, inboxId: "inbox-agent", threadId: "t", email })
    await records.keepFile("in-1", "file-1", Buffer.from("abc").toString("base64"))
    const transport = sandboxTransport(local.db, config)
    expect(await transport.getEmail("in-1")).toEqual(email)
    expect(await transport.getEmail("other")).toBeNull()
    expect(Buffer.from((await transport.getAttachment("in-1", "file-1", 3))!).toString()).toBe("abc")
    expect(await transport.getAttachment("in-1", "file-1", 2)).toBeNull()
    expect(await transport.getAttachment("in-1", "file-2", 9)).toBeNull()
  })

  it("keeps one email per key in the outbox, and tells a repeat from another body", async () => {
    const transport = sandboxTransport(local.db, config)
    const reply = { emailId: "in-1", threadId: "t", inboxId: "inbox-agent", text: "Hello", html: "<p>Hello</p>", headers: {}, idempotencyKey: "reply/in-1/menu", attachments: [{ filename: "a.json", content: "e30=", contentType: "application/json" }] }
    const id = await transport.replyInThread(reply)
    expect(id).toMatch(/^sandbox-/)
    expect(await transport.replyInThread(reply)).toBe(id)
    expect(await transport.replyInThread({ ...reply, text: "Other" })).toBe(ALREADY_SENT)
    const records = sandboxRecords(local.db)
    expect(await records.allSent()).toMatchObject([{ key: "reply/in-1/menu", kind: "reply", to: "jane@example.org", text: "Hello", html: true, files: [{ name: "a.json", base64Length: 4 }] }])
    expect(await records.file("reply/in-1/menu", "html")).toBe("<p>Hello</p>")
    expect(await records.file("reply/in-1/menu", "0")).toBe("e30=")
  })

  it("knows the addresses of its two inboxes", async () => {
    const transport = sandboxTransport(local.db, config)
    expect(await transport.inboxAddress(config.resend.agentInboxId)).toBe(config.addresses.agent)
    expect(await transport.inboxAddress(HUMAN_INBOX)).toBe(OPERATOR.emailHuman.toLowerCase())
    expect(await transport.inboxAddress("other")).toBeNull()
  })
})
