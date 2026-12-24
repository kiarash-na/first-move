import "@tanstack/react-start/server-only"
import { escapeHtml } from "@/emails/render/html"
import { FAKE_SIGNALS } from "./fake-decision-model"
import type { ReceivedMail, SentMail } from "./records"

export interface OutboxView {
  /** What the settings switch on, in words. */
  status: string
  /** The answer to the last form. */
  message: string | null
  received: (ReceivedMail & { result: string | null })[]
  sent: SentMail[]
}

const time = (at: number) => `<time>${new Date(at).toISOString().replace("T", " ").slice(0, 19)}</time>`
const link = (key: string, file: string, label: string) => `<a href="/outbox?key=${encodeURIComponent(key)}&amp;file=${encodeURIComponent(file)}">${escapeHtml(label)}</a>`

/** Addresses in a text become links, so the confirm link can be opened from here; an email writes them in brackets. */
const linked = (text: string) => escapeHtml(text).replace(/https?:\/\/[^\s<>"()]+/g, (url) => `<a href="${url}">${url}</a>`)

function sentCard(mail: SentMail): string {
  const files = [...(mail.html ? [link(mail.key, "html", "as HTML")] : []), ...mail.files.map((file, index) => link(mail.key, String(index), file.name))]
  return `<article data-kind="${mail.kind}" data-key="${escapeHtml(mail.key)}"><h3>${escapeHtml(mail.subject)}</h3>
<p>${time(mail.at)} · ${mail.kind} · to ${escapeHtml(mail.to)} · <code>${escapeHtml(mail.key)}</code></p>
<pre>${linked(mail.text)}</pre>${files.length ? `<p>${files.join(" · ")}</p>` : ""}</article>`
}

function receivedCard({ at, email, result }: OutboxView["received"][number]): string {
  return `<article data-email="${escapeHtml(email.id)}"><h3>${escapeHtml(email.subject || "(no subject)")}</h3>
<p>${time(at)} · from ${escapeHtml(email.from ?? "?")} · result <strong data-result>${escapeHtml(result ?? "none yet")}</strong>${email.attachments.length ? ` · ${email.attachments.length} file(s)` : ""}</p>
<form method="post"><button name="again" value="${escapeHtml(email.id)}">Deliver the same event again</button></form></article>`
}

const FORM = `<form method="post" enctype="multipart/form-data">
<label>From (only @example.com, .org, .net) <input name="from" value="maya@example.com" required></label>
<label>To <select name="to"><option value="agent">agent@</option><option value="human">human@</option></select></label>
<label>Sender checks (DMARC) <select name="dmarc"><option>pass</option><option>fail</option></select></label>
<label>Subject <input name="subject" value="Quick Check"></label>
<label>Text <textarea name="text" rows="8">Hello, can you help me with a Quick Check?</textarea></label>
<label>Files <input name="files" type="file" multiple></label>
<button name="send" value="1">Send to the mail agent</button></form>`

const STYLE = `body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem;color:#111;background:#fff}
label{display:block;margin:.75rem 0}input,select,textarea{display:block;width:100%;box-sizing:border-box;font:inherit;padding:.4rem;border:1px solid #777}
button{font:inherit;padding:.4rem .8rem}article{border-top:1px solid #bbb;padding:.5rem 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f4f4f4;padding:.75rem}h3{margin:.5rem 0}`

/** The beta's outbox: a tool for testing, English only, that the public site does not have. */
export function outboxPage({ status, message, received, sent }: OutboxView): string {
  const newest = <T extends { at: number }>(mails: T[]) => [...mails].sort((a, b) => b.at - a.at)
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Outbox</title><style>${STYLE}</style></head><body>
<h1>Outbox</h1><p>${escapeHtml(status)} No email leaves this site, and none arrives. Reload to see new ones.</p>
${message ? `<p role="status"><strong>${escapeHtml(message)}</strong></p>` : ""}
<h2>Invent an email</h2>${FORM}
<p>With fake models: <code>number: value</code> answers a question of the last email, and ${Object.values(FAKE_SIGNALS)
    .map((word) => `<code>${word}</code>`)
    .join(", ")} in the text make the guard react.</p>
<h2>Sent (${sent.length})</h2>${newest(sent).map(sentCard).join("\n")}
<h2>Received (${received.length})</h2>${newest(received).map(receivedCard).join("\n")}</body></html>`
}
