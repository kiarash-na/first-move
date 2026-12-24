import "@tanstack/react-start/server-only"
import type { MailBindings } from "../bindings"
import type { MailAgentConfig } from "../env"
import { sandboxTransport } from "../sandbox/transport"
import { resendTransport, type MailTransport } from "./transport"

/** Resend, or in the sandbox an outbox in the database: then no email can leave. */
export function liveTransport({ DB }: MailBindings, config: MailAgentConfig): MailTransport {
  return config.sandbox ? sandboxTransport(DB, config) : resendTransport(config.resend.apiKey)
}
