/**
 * The two modules of the Worker runtime that the workflows import. Cloudflare's own types declare
 * them globally, together with a second `Response`, `fetch` and more that clash with the browser's.
 */
declare module "cloudflare:workers" {
  import type { CloudflareWorkersModule, ExecutionContext } from "@cloudflare/workers-types"

  export type WorkflowEvent<T> = CloudflareWorkersModule.WorkflowEvent<T>
  export type WorkflowStep = CloudflareWorkersModule.WorkflowStep
  export type WorkflowDelayFunction = CloudflareWorkersModule.WorkflowDelayFunction
  export abstract class WorkflowEntrypoint<Env, Params> {
    constructor(ctx: ExecutionContext, env: Env)
    protected ctx: ExecutionContext
    protected env: Env
    run(event: Readonly<WorkflowEvent<Params>>, step: WorkflowStep): Promise<unknown>
  }
}

declare module "cloudflare:workflows" {
  /** Ends the run at once: no retry can help. */
  export class NonRetryableError extends Error {
    constructor(message: string, name?: string)
  }
}
