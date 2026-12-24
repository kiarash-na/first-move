import { WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep } from "cloudflare:workers"
import { NonRetryableError } from "cloudflare:workflows"
import type { MailBindings } from "@/lib/mail-agent/bindings"
import { inboundFlow, type InboundSteps } from "@/lib/mail-agent/pipeline/flow"
import type { InboundInput, MailDeps } from "@/lib/mail-agent/pipeline/types"
import { durableStep } from "./durable-step"

/** The pipeline loads inside the steps: a Worker that only answers a page never needs it. */
async function liveDeps(bindings: MailBindings): Promise<MailDeps> {
  const deps = (await import("@/lib/mail-agent/pipeline/deps")).liveDeps(bindings)
  if (!deps) throw new NonRetryableError("The email agent is not configured")
  return deps
}

function durableSteps(step: WorkflowStep, bindings: MailBindings): InboundSteps {
  return {
    triage: (input, now) =>
      durableStep(step, "triage", 3, async () => (await import("@/lib/mail-agent/pipeline/triage")).triage(await liveDeps(bindings), input, now)),
    askConsent: (input, now) =>
      durableStep(step, "ask consent", 6, async () => (await import("@/lib/mail-agent/pipeline/ask-consent")).askConsent(await liveDeps(bindings), input, now)),
    judge: (input, now) =>
      durableStep(step, "judge", 3, async () => (await import("@/lib/mail-agent/pipeline/judge")).judgeEmail(await liveDeps(bindings), input, now)),
    act: (input, result, now) =>
      durableStep(step, "act", 6, async () => (await import("@/lib/mail-agent/pipeline/act")).act(await liveDeps(bindings), input, result, now)),
    respond: (input, action, intent, now) =>
      durableStep(step, "respond", 6, async () => (await import("@/lib/mail-agent/pipeline/respond")).respond(await liveDeps(bindings), input, action, intent, now)),
  }
}

/**
 * One email to agent@ (PLAN-AGENT-06 step 6), started by the webhook or by the confirm link. The
 * time is the event's, so every step and every retry sees the same one.
 */
export class InboundEmail extends WorkflowEntrypoint<MailBindings, InboundInput> {
  run(event: Readonly<WorkflowEvent<InboundInput>>, step: WorkflowStep): Promise<string> {
    return inboundFlow(durableSteps(step, this.env), event.payload, event.timestamp.getTime())
  }
}
