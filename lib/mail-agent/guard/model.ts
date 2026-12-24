import "@tanstack/react-start/server-only"
import type { Ai } from "@cloudflare/workers-types"
import { APICallError, type Experimental_DecisionModel } from "ai"
import { z } from "zod"
import { askGateway } from "../ask-gateway"
import type { MailAgentConfig } from "../env"

type DecisionModel = Exclude<Experimental_DecisionModel, string | { doEvaluate: unknown }>
type CallOptions = Parameters<DecisionModel["doDecide"]>[0]
type Question = CallOptions["questions"][string]
type Answer = Awaited<ReturnType<DecisionModel["doDecide"]>>["answers"][string]

const PROVIDER = "typesafe"

const ANSWER = z.discriminatedUnion("type", [
  z.object({ type: z.literal("noul"), noul: z.number() }).transform(({ noul }): Answer => ({ type: "boolean", probability: noul })),
  z
    .object({ type: z.literal("choice"), choice: z.string(), probabilities: z.record(z.string(), z.number()) })
    .transform(({ choice, probabilities }): Answer => ({ type: "choice", choice, probabilities })),
])
const RESULT = z.object({ model: z.string(), answers: z.record(z.string(), ANSWER), usage: z.object({ input_tokens: z.number(), output_tokens: z.number() }).optional() })

/** Jev calls a yes-or-no question `noul`. */
const toJev = (question: Question) => (question.type === "boolean" ? { ...question, type: "noul" } : question)

/** The guard sends one JSON object, or the text of a file. */
function toState(parts: CallOptions["state"]): unknown {
  const [part] = parts
  if (parts.length === 1 && part.type === "json") return part.value
  if (parts.length === 1 && part.type === "text") return part.text
  throw new Error("Jev is asked about one JSON value or one text")
}

/** Jev through the Worker's AI Gateway (D-52), in the form the AI SDK asks for decisions. */
export function decisionModel(ai: Ai, { gateway }: Pick<MailAgentConfig, "gateway">): DecisionModel {
  const model = gateway.decisionModel
  return {
    specificationVersion: "v4",
    provider: PROVIDER,
    modelId: model,
    supportedQuestionTypes: ["choice", "boolean"],
    async doDecide({ state, questions, abortSignal }) {
      const input = { state: toState(state), questions: Object.fromEntries(Object.entries(questions).map(([id, question]) => [id, toJev(question)])) }
      const response = await askGateway(ai, { gatewayId: gateway.id, model, provider: PROVIDER, input, signal: abortSignal })
      if (!response.ok) {
        await response.body?.cancel()
        // The SDK tries again when the status says that it may pass. The email itself stays out of the error.
        throw new APICallError({ message: `Jev answered ${response.status}`, url: model, requestBodyValues: {}, statusCode: response.status })
      }
      const { answers, usage, model: modelId } = RESULT.parse(await response.json())
      return { answers, ...(usage && { usage: { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens } }), warnings: [], response: { modelId } }
    },
  }
}
