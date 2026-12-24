import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers"
import { NonRetryableError } from "cloudflare:workflows"
import type { MailBindings } from "@/lib/mail-agent/bindings"
import type { InboundRef } from "@/lib/mail-agent/inbound/event"
import { durableStep } from "./durable-step"

/** One email to human@ (O8), started by the webhook: ids only, the step fetches the email and passes it on. */
export class HumanRelay extends WorkflowEntrypoint<MailBindings, InboundRef> {
  run(event: Readonly<WorkflowEvent<InboundRef>>, step: WorkflowStep): Promise<string> {
    return durableStep(step, "relay", 6, async () => {
      const [{ relayDeps }, { relayToPerson }] = await Promise.all([import("@/lib/mail-agent/relay/deps"), import("@/lib/mail-agent/relay/relay")])
      const deps = relayDeps(this.env)
      if (!deps) throw new NonRetryableError("The email configuration is incomplete or the human@ relay is off")
      return relayToPerson(deps, event.payload, event.timestamp.getTime())
    })
  }
}
