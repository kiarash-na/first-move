import "@tanstack/react-start/server-only"
import type { AlertDeps } from "../admin/alert"
import type { MailBindings } from "../bindings"
import { readMailAgentEnv } from "../env"
import { liveTransport } from "../inbound/live-transport"
import { createD1Store } from "../store/d1"

/**
 * What the human@ relay needs: store and mail, no model. It runs only when its own switch
 * `EMAIL_HUMAN_RELAY_ENABLED` is on, independent of the AI agent's: human@ is a person's
 * address, not the agent's. Null when the configuration is incomplete or the relay is off.
 */
export function relayDeps(bindings: MailBindings): AlertDeps | null {
  const env = readMailAgentEnv(bindings)
  if (env.status === "incomplete" || !env.config.humanRelay) return null
  return { config: env.config, store: createD1Store(bindings.DB), transport: liveTransport(bindings, env.config) }
}
