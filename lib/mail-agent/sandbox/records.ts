import "@tanstack/react-start/server-only"
import type { D1Database } from "@cloudflare/workers-types"
import type { InboundEmail } from "../inbound/transport"
import { createD1Store } from "../store/d1"

const PREFIX = "fm:sandbox:"
const OUT = `${PREFIX}out:`
const IN = `${PREFIX}in:`
const FILE = `${PREFIX}file:`
/** Everything of the sandbox goes after a week. */
const TTL_MS = 7 * 86_400_000

/** An invented email, and the inbox and thread it arrived in. */
export interface ReceivedMail {
  at: number
  inboxId: string
  threadId: string
  email: InboundEmail
}

/** An email the agent would have sent. Its HTML and files are kept apart, so a list stays small. */
export interface SentMail {
  at: number
  /** The idempotency key: one email per key, as with Resend. */
  key: string
  id: string
  /** The body it was sent with, so a second, different one under the same key is told apart. */
  digest: string
  kind: "reply" | "send" | "forward"
  from: string | null
  to: string
  subject: string
  text: string
  headers: Record<string, string>
  html: boolean
  files: { name: string; type: string; base64Length: number }[]
}

/** What the sandbox keeps in the mail table of the beta's own database. */
export function sandboxRecords(db: D1Database) {
  const store = createD1Store(db)

  async function list<T>(prefix: string): Promise<T[]> {
    // The store creates its table with the first use.
    await store.get(prefix)
    const rows = await db
      .prepare("SELECT key, value FROM mail WHERE key >= ?1 AND key < ?2 AND part = 0 AND expires_at > ?3")
      .bind(prefix, `${prefix}\u{10ffff}`, Date.now())
      .run<{ key: string; value: string }>()
    const values = await Promise.all(rows.results.map((row) => store.get(row.key)))
    return values.flatMap((value) => (value === null ? [] : [JSON.parse(value) as T]))
  }
  const read = async <T>(key: string) => {
    const value = await store.get(key)
    return value === null ? null : (JSON.parse(value) as T)
  }

  return {
    store,
    received: (emailId: string) => read<ReceivedMail>(IN + emailId),
    receive: (mail: ReceivedMail) => store.set(IN + mail.email.id, JSON.stringify(mail), { ttlMs: TTL_MS }),
    sent: (key: string) => read<SentMail>(OUT + key),
    send: (mail: SentMail) => store.set(OUT + mail.key, JSON.stringify(mail), { ttlMs: TTL_MS }),
    /** A file by the email it belongs to and its name there; base64, or the HTML as text. */
    file: (owner: string, name: string) => store.get(`${FILE}${owner}/${name}`),
    keepFile: (owner: string, name: string, content: string) => store.set(`${FILE}${owner}/${name}`, content, { ttlMs: TTL_MS }),
    allReceived: () => list<ReceivedMail>(IN),
    allSent: () => list<SentMail>(OUT),
  }
}
