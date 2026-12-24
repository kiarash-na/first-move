import type { WorkflowStep } from "cloudflare:workers"
import { NonRetryableError } from "cloudflare:workflows"

interface Config {
  retries: { limit: number; backoff?: "constant" | "linear" | "exponential"; delay: (input: { ctx: { attempt: number }; error: Error }) => number }
}

/**
 * Cloudflare's step for tests: runs the work, again after an error until the limit is reached,
 * and keeps the result as text the way Cloudflare does. The delay function gets only the text of an
 * error and its result grows with `backoff`, as there. It waits for nothing, but calls `onRetry` with the delay it would have waited.
 */
export function fakeStep({ onRetry }: { onRetry?: (delay: number) => void | Promise<void> } = {}) {
  const attempts: string[] = []
  const delays: number[] = []
  const results: Record<string, string> = {}
  const step = {
    async do(name: string, { retries }: Config, work: () => Promise<unknown>) {
      for (let attempt = 1; ; attempt++) {
        attempts.push(name)
        try {
          results[name] = JSON.stringify(await work())
          return JSON.parse(results[name])
        } catch (error) {
          if (error instanceof NonRetryableError || attempt > retries.limit) throw error
          const factor = { constant: 1, linear: attempt, exponential: 2 ** (attempt - 1) }[retries.backoff ?? "exponential"]
          const delay = retries.delay({ ctx: { attempt }, error: new Error((error as Error).message) }) * factor
          delays.push(delay)
          await onRetry?.(delay)
        }
      }
    },
  }
  return { step: step as unknown as WorkflowStep, attempts, delays, results }
}
