import "@tanstack/react-start/server-only"
import { Resend } from "resend"
import type { MailBindings } from "../bindings"
import type { MailAgentEnv } from "../env"
import { logEvent } from "../log"
import type { InboundInput } from "../pipeline/types"
import { createD1Store } from "../store/d1"
import { keys, TTL } from "../store/keys"
import type { MailStore } from "../store/store"
import { parseEvent, type InboundRef } from "./event"
import { readBody } from "./read-body"
import { verifyWebhook } from "./verify"

/** Larger webhook bodies are refused before they are read in full (PLAN-AGENT-06 step 5). */
export const MAX_WEBHOOK_BYTES = 256 * 1024

export interface WebhookClients {
  resend: Pick<Resend, "webhooks">
  store: MailStore
}

export interface WebhookDeps {
  env: MailAgentEnv
  clients(): WebhookClients
  /** Starts the `InboundEmail` workflow for one email. */
  start(input: InboundInput): Promise<unknown>
  /** Starts the human@ relay for an email to another inbox; the `HumanRelay` workflow. */
  startRelay(ref: InboundRef): Promise<unknown>
  now: number
}

const reply = (status: number, result: string) => {
  logEvent("webhook", { result, status })
  return new Response(null, { status })
}

/**
 * Resend's webhook for the inboxes (PLAN-AGENT-06 step 5, O8). Without a complete configuration
 * the route does not exist (404). Otherwise: a bounded read, the Svix signature on the raw body,
 * then only inbound `inbox.email.received` events go on. The agent's inbox starts the agent's
 * run, unless the agent is switched off; any other inbox starts the human@ relay, which checks
 * the inbox and passes human@'s mail on to a person without a model, unless the relay is switched
 * off (`EMAIL_HUMAN_RELAY_ENABLED`; the mail then stays in its inbox). Each Svix message starts one
 * run; when the start fails, the marker goes again so Resend's retry can start it. Responses
 * carry no detail.
 */
export async function handleWebhook(request: Request, deps: WebhookDeps): Promise<Response> {
  const { env } = deps
  if (env.status === "incomplete") return new Response(null, { status: 404 })

  const raw = await readBody(request, MAX_WEBHOOK_BYTES)
  if (raw === null) return reply(413, "too-large")

  const { config } = env
  const { resend, store } = deps.clients()
  const verified = verifyWebhook(resend, raw, request.headers, config.resend.webhookSecret, deps.now)
  if (!verified.ok) return reply(400, "unverified")

  const event = parseEvent(verified.payload)
  if (event.kind === "invalid") return reply(400, "invalid-event")
  if (event.kind === "ignored") return reply(200, "other-type")
  if (event.direction === "outbound") return reply(200, "outbound")
  const agent = event.ref.inboxId === config.resend.agentInboxId
  if (agent && env.status === "disabled") return reply(200, "disabled")
  if (!agent && !config.humanRelay) return reply(200, "relay-off")

  const marker = keys.event(verified.svixId)
  if (!(await store.set(marker, "1", { ttlMs: TTL.event, ifAbsent: true }))) return reply(200, "duplicate")
  try {
    await (agent ? deps.start({ ...event.ref, origin: "webhook" }) : deps.startRelay(event.ref))
  } catch {
    await store.del(marker)
    return reply(500, "start-failed")
  }
  return reply(200, agent ? "started" : "relay-started")
}

/** The live clients: `verify` makes no API call, so Resend needs no key here. */
export function webhookClients({ DB }: MailBindings): WebhookClients {
  return { resend: new Resend("re_none"), store: createD1Store(DB) }
}
