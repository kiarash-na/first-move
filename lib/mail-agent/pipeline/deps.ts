import "@tanstack/react-start/server-only"
import type { MailBindings } from "../bindings"
import { readMailAgentEnv, type MailAgentConfig } from "../env"
import { decisionModel } from "../guard/model"
import { liveTransport } from "../inbound/live-transport"
import { fakeDecisionModel } from "../sandbox/fake-decision-model"
import { fakeTextModel } from "../sandbox/fake-text-model"
import { createD1Store } from "../store/d1"
import { anthropicTextModel } from "../text/anthropic"
import type { MailDeps } from "./types"

/** Jev and Claude, or in their place answers that cost nothing (`EMAIL_AGENT_MODELS`). */
function models({ AI }: MailBindings, config: MailAgentConfig): Pick<MailDeps, "decisionModel" | "textModel"> {
  if (config.models === "fake") return { decisionModel: fakeDecisionModel(), textModel: fakeTextModel() }
  return { decisionModel: decisionModel(AI, config), textModel: anthropicTextModel(AI, config) }
}

/** What a run works with, from the Worker's bindings: store, mail and models; null unless the agent is ready. */
export function liveDeps(bindings: MailBindings): MailDeps | null {
  const env = readMailAgentEnv(bindings)
  if (env.status !== "ready") return null
  const { config } = env
  return { config, store: createD1Store(bindings.DB), transport: liveTransport(bindings, config), ...models(bindings, config) }
}
