import "@tanstack/react-start/server-only"
import type { ReceivedMail } from "./records"

/** The event Resend sends for a received email, signed with the webhook's secret the way Resend signs it (Svix). */
export async function signedEvent(url: string, webhookSecret: string, { inboxId, threadId, email }: ReceivedMail, now: number): Promise<Request> {
  const body = JSON.stringify({ type: "inbox.email.received", created_at: new Date(now).toISOString(), data: { inbox_id: inboxId, thread_id: threadId, email_id: email.id, email: { direction: "inbound" } } })
  // One id per email: delivering it again is a repeated webhook.
  const id = `msg_${email.id}`
  const timestamp = String(Math.floor(now / 1000))
  const secret = new Uint8Array(Buffer.from(webhookSecret.replace(/^whsec_/, ""), "base64"))
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${timestamp}.${body}`))
  const headers = { "Content-Type": "application/json", "svix-id": id, "svix-timestamp": timestamp, "svix-signature": `v1,${Buffer.from(signature).toString("base64")}` }
  return new Request(url, { method: "POST", headers, body })
}
