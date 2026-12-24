import "@tanstack/react-start/server-only"
import type { MailBindings } from "../bindings"
import { readMailAgentEnv, type MailAgentConfig } from "../env"
import { deleteExpired } from "../store/d1"
import { keys } from "../store/keys"
import { accessSettings, passedAccess } from "./access"
import { inventedMail } from "./invented-mail"
import { outboxPage } from "./outbox-page"
import { sandboxRecords, type ReceivedMail } from "./records"
import { signedEvent } from "./signed-event"

export interface OutboxDeps {
  bindings: MailBindings
  /** The Worker's own webhook endpoint, asked like Resend asks it. */
  webhook(request: Request): Promise<Response>
  now: number
}

const page = (html: string, status = 200) => new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })

const statusLine = (enabled: boolean, config: MailAgentConfig) =>
  `Agent ${enabled ? "on" : "off"}, human@ relay ${config.humanRelay ? "on" : "off"}, ${config.models} models.`

function messageOf(answer: string | null): string | null {
  if (answer === null) return null
  return /^\d{3}$/.test(answer) ? `Delivered; the webhook answered ${answer}.` : "Not delivered: the sender must be an example address, and all files together at most 40 MB."
}

/** A mail's HTML is shown as a mail program would: styles, but no script and no access to the site. */
const HTML_POLICY = "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src https: data:"

type Records = ReturnType<typeof sandboxRecords>

/** A sent email's HTML or one of its files. */
async function sentFile(records: Records, key: string, name: string): Promise<Response> {
  const [mail, content] = await Promise.all([records.sent(key), records.file(key, name)])
  if (!mail || content === null) return new Response(null, { status: 404 })
  if (name === "html") return new Response(content, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Content-Security-Policy": HTML_POLICY } })
  const file = mail.files[Number(name)]
  return new Response(Buffer.from(content, "base64"), {
    headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file?.name ?? "file")}`, "Cache-Control": "no-store" },
  })
}

/** The email a form asks to deliver: an invented one, kept first so the agent can fetch it, or one from before. */
async function mailOf(records: Records, form: FormData, config: MailAgentConfig, now: number): Promise<ReceivedMail | null> {
  const again = form.get("again")
  if (typeof again === "string") return records.received(again)
  const invented = await inventedMail(form, config, now)
  if (!invented) return null
  for (const file of invented.files) await records.keepFile(invented.mail.email.id, file.id, Buffer.from(file.bytes).toString("base64"))
  await records.receive(invented.mail)
  return invented.mail
}

/**
 * `/outbox` of the closed beta: shows what the mail agent would have sent, and delivers invented
 * emails to the real webhook with a real signature. Null, so not there at all, unless the sandbox
 * is on and the login is configured; closed to everyone whose login token does not hold.
 */
export async function handleOutbox(request: Request, { bindings, webhook, now }: OutboxDeps): Promise<Response | null> {
  const env = readMailAgentEnv(bindings)
  const access = accessSettings(bindings)
  if (env.status === "incomplete" || !env.config.sandbox || !access) return null
  if (!(await passedAccess(request, access))) return new Response(null, { status: 403 })

  const { config } = env
  const url = new URL(request.url)
  const records = sandboxRecords(bindings.DB)

  if (request.method === "POST") {
    // Only this page's own form: under the site's referrer policy a form sends no usable `Origin`.
    if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return new Response(null, { status: 403 })
    const mail = await mailOf(records, await request.formData(), config, now)
    const answer = mail && (await webhook(await signedEvent(new URL("/api/mail/inbound", url).href, config.resend.webhookSecret, mail, now)))
    // Back to the page with a redirect, so a reload delivers nothing again.
    return new Response(null, { status: 303, headers: { Location: `/outbox?answer=${answer ? answer.status : "none"}`, "Cache-Control": "no-store" } })
  }
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET, POST" } })

  const key = url.searchParams.get("key")
  if (key) return sentFile(records, key, url.searchParams.get("file") ?? "html")

  // The beta has no cron, so the page itself clears out what has expired.
  await deleteExpired(bindings.DB, now)
  const [received, sent] = await Promise.all([records.allReceived(), records.allSent()])
  const results = await Promise.all(received.map((mail) => records.store.get(keys.done(mail.email.id))))
  return page(outboxPage({ status: statusLine(env.status === "ready", config), message: messageOf(url.searchParams.get("answer")), received: received.map((mail, index) => ({ ...mail, result: results[index] })), sent }))
}
