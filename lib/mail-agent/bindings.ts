import type { Ai, D1Database } from "@cloudflare/workers-types"

/** What the mail agent uses of the Worker: its database, its models, and its settings as text. */
export interface MailBindings {
  DB: D1Database
  AI: Ai
  [name: string]: unknown
}
