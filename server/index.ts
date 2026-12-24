import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types"
import handler from "@tanstack/react-start/server-entry"

import type { Env, Runs } from "./env"
import { finish } from "./finish"
import { dailyCleanup } from "./mail"
import { respond } from "./respond"

export { HumanRelay } from "@/workflows/human-relay"
export { InboundEmail } from "@/workflows/inbound-email"

/** The Worker behind the finished files: it only gets what is none of them. */
export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return finish(request, respond(request, (page) => handler.fetch(page), { env, runs: ctx.exports as unknown as Runs }), ctx)
  },
  scheduled(_: ScheduledController, env: Env): Promise<void> {
    return dailyCleanup(env)
  },
}
