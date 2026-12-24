import "@tanstack/react-start/server-only"
import type { D1Database } from "@cloudflare/workers-types"
import { OPERATOR } from "@/lib/legal/operator"
import type { MailAgentConfig } from "../env"
import { ALREADY_SENT, type ForwardedEmail, type MailTransport, type NewEmail, type OutboundAttachment, type ThreadReply } from "../inbound/transport"
import { sandboxRecords, type SentMail } from "./records"

/** The inbox of human@ in the sandbox; the agent's has the configured id. */
export const HUMAN_INBOX = "sandbox-human"

async function digestOf(message: object): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(message)))
  return Buffer.from(hash).toString("base64url")
}

/**
 * Mail for the closed beta: invented emails come out of the database, and what the agent writes
 * goes into its outbox there. Nothing is sent. As with Resend, a repeated idempotency key sends
 * nothing new, and with another body it answers as already sent.
 */
export function sandboxTransport(db: D1Database, config: Pick<MailAgentConfig, "addresses" | "resend">): MailTransport {
  const records = sandboxRecords(db)

  async function keep(message: ThreadReply | NewEmail | ForwardedEmail, fields: Pick<SentMail, "kind" | "from" | "to" | "subject">, attachments: OutboundAttachment[] = []): Promise<string> {
    const { idempotencyKey: key, text, html, headers } = message
    const digest = await digestOf(message)
    const known = await records.sent(key)
    if (known) return known.digest === digest ? known.id : ALREADY_SENT
    for (const [index, file] of attachments.entries()) await records.keepFile(key, String(index), file.content)
    if (html) await records.keepFile(key, "html", html)
    const id = `sandbox-${crypto.randomUUID()}`
    const files = attachments.map((file) => ({ name: file.filename, type: file.contentType, base64Length: file.content.length }))
    await records.send({ at: Date.now(), key, id, digest, ...fields, text, headers, html: Boolean(html), files })
    return id
  }

  return {
    async getEmail(emailId) {
      return (await records.received(emailId))?.email ?? null
    },
    async getAttachment(emailId, attachmentId, maxBytes) {
      const base64 = await records.file(emailId, attachmentId)
      if (base64 === null) return null
      const bytes = new Uint8Array(Buffer.from(base64, "base64"))
      return bytes.byteLength > maxBytes ? null : bytes
    },
    async replyInThread(reply) {
      const mail = await records.received(reply.emailId)
      const to = mail?.email.replyTo[0] ?? mail?.email.from ?? ""
      return keep(reply, { kind: "reply", from: config.addresses.agent, to, subject: `Re: ${mail?.email.subject ?? ""}` }, reply.attachments)
    },
    send: (email) => keep(email, { kind: "send", from: email.from, to: email.to, subject: email.subject }, email.attachments),
    forward: (email) => keep(email, { kind: "forward", from: email.from, to: email.to, subject: email.subject }),
    async inboxAddress(inboxId) {
      if (inboxId === config.resend.agentInboxId) return config.addresses.agent
      return inboxId === HUMAN_INBOX ? OPERATOR.emailHuman.toLowerCase() : null
    },
  }
}
