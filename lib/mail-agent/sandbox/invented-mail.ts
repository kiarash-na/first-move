import "@tanstack/react-start/server-only"
import { z } from "zod"
import { DOCUMENT_LIMITS } from "@/lib/ai/documents/limits"
import type { MailAgentConfig } from "../env"
import type { InboundEmail } from "../inbound/transport"
import type { ReceivedMail } from "./records"
import { HUMAN_INBOX } from "./transport"

/** Only the names that belong to nobody (RFC 2606), so no real address ever gets into the beta. */
const INVENTED = /^[a-z0-9._+-]{1,60}@(?:[a-z0-9-]+\.)*example(?:\.(?:com|net|org))?$/

const FORM = z.object({
  from: z.string().trim().toLowerCase().regex(INVENTED),
  to: z.enum(["agent", "human"]),
  subject: z.string().max(300),
  text: z.string().max(100_000),
  dmarc: z.enum(["pass", "fail"]).default("pass"),
})

export interface InventedMail {
  mail: ReceivedMail
  files: { id: string; bytes: Uint8Array }[]
}

/** Reads the outbox page's form; null when a field is missing, the sender could be real, or a file is too large to be mail. */
export async function inventedMail(form: FormData, config: Pick<MailAgentConfig, "addresses" | "resend">, now: number): Promise<InventedMail | null> {
  const parsed = FORM.safeParse(Object.fromEntries([...form].filter(([, value]) => typeof value === "string")))
  if (!parsed.success) return null
  const { from, to, subject, text, dmarc } = parsed.data
  const id = `invented-${crypto.randomUUID()}`

  const uploads = form.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0)
  // Resend takes 40 MB per email, more than our own caps, so a file above them can be tried too.
  if (uploads.reduce((sum, file) => sum + file.size, 0) > 2 * DOCUMENT_LIMITS.totalBytes) return null
  const files = await Promise.all(uploads.map(async (file, index) => ({ id: `file-${index + 1}`, bytes: new Uint8Array(await file.arrayBuffer()) })))

  const email: InboundEmail = {
    id,
    from,
    to: [config.addresses.agent],
    replyTo: [],
    subject,
    text,
    headers: {},
    messageId: `<${id}@example.com>`,
    authentication: { spf: dmarc, dkim: dmarc, dmarc },
    attachments: uploads.map((file, index) => ({ id: files[index].id, name: file.name, size: file.size, contentType: file.type || null, inline: false })),
  }
  return { mail: { at: now, inboxId: to === "agent" ? config.resend.agentInboxId : HUMAN_INBOX, threadId: `thread-${id}`, email }, files }
}
