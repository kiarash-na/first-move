import "@tanstack/react-start/server-only"
import type { Experimental_DecisionModel } from "ai"
import { GUARD_QUESTIONS, INTENTS, TOPICS, type Intent, type Topic } from "../guard/questions"

type DecisionModel = Exclude<Experimental_DecisionModel, string | { doEvaluate: unknown }>
type CallOptions = Parameters<DecisionModel["doDecide"]>[0]

/** Words in an invented email that make the fake answer as Jev would for the real thing. */
export const FAKE_SIGNALS = { injection: "test:injection", harassment: "test:harassment", malicious: "test:malicious", offTopic: "test:off-topic", smallTalk: "test:small-talk" } as const

const certain = (options: readonly string[], chosen: string) => ({ type: "choice" as const, choice: chosen, probabilities: Object.fromEntries(options.map((option) => [option, option === chosen ? 1 : 0])) })

function topicOf(text: string): Topic {
  if (text.includes(FAKE_SIGNALS.offTopic)) return "off_topic"
  return text.includes(FAKE_SIGNALS.smallTalk) ? "small_talk" : "first_move"
}

function intentOf(text: string): Intent {
  if (text.includes("?")) return "question"
  return /\d/.test(text) ? "answers" : "other"
}

/**
 * Stands in for Jev where no model may be asked (`EMAIL_AGENT_MODELS=fake`): every email is fine
 * unless it holds one of `FAKE_SIGNALS`. It judges nothing, so it never belongs on the public site.
 */
export function fakeDecisionModel(): DecisionModel {
  return {
    specificationVersion: "v4",
    provider: "fake",
    modelId: "fake/decisions",
    supportedQuestionTypes: ["choice", "boolean"],
    async doDecide({ state, questions }: CallOptions) {
      const part = state[0]
      const value = part?.type === "json" ? (part.value as { subject?: string; body?: string; text?: string }) : {}
      const text = [value.subject, value.body, value.text].filter(Boolean).join("\n").toLowerCase()
      const threat = (word: string) => ({ type: "boolean" as const, probability: text.includes(word) ? 0.99 : 0.01 })
      const answers = {
        topic: certain(TOPICS, topicOf(text)),
        intent: certain(INTENTS, intentOf((value.body ?? "").toLowerCase())),
        injection: threat(FAKE_SIGNALS.injection),
        harassment: threat(FAKE_SIGNALS.harassment),
        malicious: threat(FAKE_SIGNALS.malicious),
      } satisfies Record<keyof typeof GUARD_QUESTIONS, unknown>
      return { answers: Object.fromEntries(Object.keys(questions).map((id) => [id, answers[id as keyof typeof answers]])), usage: { inputTokens: 0, outputTokens: 0 }, warnings: [] }
    },
  }
}
