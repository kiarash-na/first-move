import type { Context } from "./env"
import type { Endpoints } from "./respond"

type Handler = (request: Request, context: Context) => Promise<Response>

/** Resend's webhook for agent@ and human@ (PLAN-AGENT-06 step 5, O8). */
const inbound: Handler = async (request, { env, runs }) => {
  const [{ readMailAgentEnv }, { handleWebhook, webhookClients }] = await Promise.all([import("@/lib/mail-agent/env"), import("@/lib/mail-agent/inbound/webhook")])
  return handleWebhook(request, {
    env: readMailAgentEnv(env),
    clients: () => webhookClients(env),
    start: (params) => runs.InboundEmail.create({ params }),
    startRelay: (params) => runs.HumanRelay.create({ params }),
    now: Date.now(),
  })
}

/** The consent click from `/[lang]/mail/confirm` (PLAN-AGENT-06 step 8). */
const confirm: Handler = async (request, { env, runs }) => {
  const [{ readMailAgentEnv }, { handleConfirm }, { createD1Store }, { getDictionary }] = await Promise.all([
    import("@/lib/mail-agent/env"),
    import("@/lib/mail-agent/consent/confirm"),
    import("@/lib/mail-agent/store/d1"),
    import("@/lib/i18n/get-dictionary"),
  ])
  const [terms, privacy] = await Promise.all([getDictionary("en", "terms"), getDictionary("en", "privacy")])
  return handleConfirm(request, {
    env: readMailAgentEnv(env),
    store: () => createD1Store(env.DB),
    start: (params) => runs.InboundEmail.create({ params }),
    versions: { terms: terms.version, privacy: privacy.version },
    now: Date.now(),
  })
}

const ENDPOINTS: Readonly<Record<string, Handler>> = { "/api/mail/inbound": inbound, "/api/mail/confirm": confirm }

/**
 * The mail agent's endpoints, POST only; its code loads with the first request. Without its
 * settings they answer 404, as if they were not there, and nothing else of the site changes.
 */
async function mailEndpoint(request: Request, url: URL, context: Context): Promise<Response | null> {
  const handler = Object.hasOwn(ENDPOINTS, url.pathname) ? ENDPOINTS[url.pathname] : null
  if (!handler) return null
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } })
  return handler(request, context)
}

/** The closed beta's outbox; null on the public site, where the address does not exist. */
async function outbox(request: Request, url: URL, context: Context): Promise<Response | null> {
  if (url.pathname !== "/outbox" || !context.env.EMAIL_AGENT_SANDBOX) return null
  const { handleOutbox } = await import("@/lib/mail-agent/sandbox/outbox")
  const webhook = (event: Request) => inbound(event, context)
  return handleOutbox(request, { bindings: context.env, webhook, now: Date.now() })
}

/** Everything the mail agent answers. */
export const answerMail =
  (context: Context): Endpoints =>
  async (request, url) =>
    (await mailEndpoint(request, url, context)) ?? (await outbox(request, url, context))

/** Deletes what has expired from the mail agent's database, once a day. */
export async function dailyCleanup({ DB }: Pick<Context["env"], "DB">): Promise<void> {
  const [{ deleteExpired }, { logEvent }] = await Promise.all([import("@/lib/mail-agent/store/d1"), import("@/lib/mail-agent/log")])
  logEvent("cleanup", { rows: await deleteExpired(DB, Date.now()) })
}
