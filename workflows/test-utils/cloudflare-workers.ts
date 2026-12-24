/** `cloudflare:workers` for tests: the base class keeps what the Worker hands to a run. */
export class WorkflowEntrypoint<Env = unknown> {
  constructor(
    protected ctx: unknown,
    protected env: Env,
  ) {}
}
