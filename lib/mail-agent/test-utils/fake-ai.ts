import type { Ai } from "@cloudflare/workers-types"

export interface AiCall {
  model: string
  input: Record<string, unknown>
  options: Record<string, unknown>
}

/** The Worker's AI binding for tests: answers with the given bodies (or failing statuses) in turn and records each call. */
export function fakeAi(...answers: (Record<string, unknown> | number)[]) {
  const calls: AiCall[] = []
  const run = async (model: string, input: Record<string, unknown>, options: Record<string, unknown>) => {
    calls.push({ model, input, options })
    const next = answers.shift() ?? 500
    return typeof next === "number" ? Response.json({ error: { type: "api_error", message: "down" } }, { status: next }) : Response.json(next)
  }
  return { ai: { run } as unknown as Ai, calls }
}
