import { NonRetryableError } from "cloudflare:workflows"
import type { WorkflowDelayFunction, WorkflowStep } from "cloudflare:workers"
import { SenderBusyError } from "@/lib/mail-agent/pipeline/types"

/**
 * A busy sender's lock is mostly free again soon. A run that died holds it for two minutes, so
 * later attempts wait longer: six of them outlast it. Anything else gets twice the time with every
 * attempt. The step's `backoff` must be "constant": Cloudflare doubles this time by itself otherwise.
 */
export const retryDelay: WorkflowDelayFunction = ({ ctx, error }) => (error.message.includes(SenderBusyError.text) ? (ctx.attempt < 3 ? 15_000 : 30_000) : 5_000 * 2 ** (ctx.attempt - 1))

/**
 * One step of a run: Cloudflare keeps its result, and runs it again on an error, up to `retries`
 * times. An error that cannot pass later (Resend refuses for good, the agent is switched off) ends
 * the run at once. Results are ids, codes and numbers, never content, because they are stored.
 */
export async function durableStep<T>(step: WorkflowStep, name: string, retries: number, work: () => Promise<T>): Promise<T> {
  const attempt = async () => {
    const { TransportError } = await import("@/lib/mail-agent/inbound/transport")
    try {
      return await work()
    } catch (error) {
      if (error instanceof TransportError && !error.retryable) throw new NonRetryableError(error.message)
      throw error
    }
  }
  return (await step.do(name, { retries: { limit: retries, delay: retryDelay, backoff: "constant" }, timeout: "5 minutes" }, attempt as () => Promise<never>)) as T
}
