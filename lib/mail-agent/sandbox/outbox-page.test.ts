// @vitest-environment node
import { describe, expect, it } from "vitest"
import { testEmail } from "../gates/test-utils/context"
import { outboxPage } from "./outbox-page"

const sent = { at: 0, key: "reply/1/menu", id: "s", digest: "d", kind: "reply" as const, from: null, to: "maya@example.com", subject: "<b>Re</b>", text: 'Open (https://beta.example/en/mail/confirm#t=v1.a.b.c) now <script>alert(1)</script>', headers: {}, html: true, files: [{ name: "a&b.json", type: "application/json", base64Length: 4 }] }

describe("the outbox page", () => {
  const html = outboxPage({ status: "Agent on.", message: null, received: [{ at: 0, inboxId: "i", threadId: "t", email: testEmail({ id: "in-1", subject: '"><img src=x>' }), result: null }], sent: [sent] })

  it("shows every text as text", () => {
    expect(html).not.toMatch(/<script>|<b>Re|<img/)
    expect(html).toContain("&lt;script&gt;")
  })

  it("links the confirm address, the HTML version and the files", () => {
    expect(html).toContain('<a href="https://beta.example/en/mail/confirm#t=v1.a.b.c">')
    expect(html).toContain('href="/outbox?key=reply%2F1%2Fmenu&amp;file=html"')
    expect(html).toContain('file=0">a&amp;b.json</a>')
  })
})
