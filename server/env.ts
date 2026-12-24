import type { Workflow } from "@cloudflare/workers-types"
import type { MailBindings } from "@/lib/mail-agent/bindings"
import type { InboundRef } from "@/lib/mail-agent/inbound/event"
import type { InboundInput } from "@/lib/mail-agent/pipeline/types"

/** What the Worker gets from `cloudflare.config.ts`. */
export interface SiteEnv {
  SITE_URL: string
  /** "true" keeps search engines away (the beta). */
  NOINDEX: string
}

/** The same with the mail agent, which reads its own settings from it. */
export interface Env extends SiteEnv, MailBindings {}

/** The Worker's own workflows, as `ctx.exports` offers them. */
export interface Runs {
  InboundEmail: Pick<Workflow<InboundInput>, "create">
  HumanRelay: Pick<Workflow<InboundRef>, "create">
}

export interface Context {
  env: Env
  runs: Runs
}
