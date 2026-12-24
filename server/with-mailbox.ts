import type { ExecutionContext, ScheduledController } from "@cloudflare/workers-types"
import handler from "@tanstack/react-start/server-entry"

import type { Env, Runs } from "./env"
import { finish } from "./finish"
import { answerMail, dailyCleanup } from "./mail"
import { respond } from "./respond"

export { HumanRelay } from "@/workflows/human-relay"
export { InboundEmail } from "@/workflows/inbound-email"

/** The Worker with the mail agent, for when the mailboxes are switched on (`config/target.ts`). */
export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const mail = answerMail({ env, runs: ctx.exports as unknown as Runs })
    return finish(request, respond(request, (page) => handler.fetch(page), env, mail), ctx)
  },
  scheduled(_: ScheduledController, env: Env): Promise<void> {
    return dailyCleanup(env)
  },
}
