import type { D1Database } from "@cloudflare/workers-types"
import { testBindings } from "@/lib/mail-agent/test-utils/bindings"
import { HumanRelay } from "@/workflows/human-relay"
import { InboundEmail } from "@/workflows/inbound-email"
import { fakeStep } from "@/workflows/test-utils/fake-step"
import type { Context, Env, Runs } from "../env"
import { answerMail } from "../mail"
import { respond } from "../respond"

const page = async () => new Response("<html>", { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } })

/**
 * The Worker for tests: its real answers, with workflows that wait until `settle` runs them one
 * after the other, as Cloudflare would later. `codes` is what each run returned.
 */
export function testWorker(DB: D1Database = {} as D1Database, overrides: Record<string, unknown> = {}) {
  const env: Env = { NOINDEX: "false", ...testBindings(DB, overrides) } as Env
  const waiting: (() => Promise<string>)[] = []
  const codes: string[] = []
  const start = (Run: typeof InboundEmail | typeof HumanRelay) => async (options?: { params?: unknown }) => {
    const event = { payload: options?.params, timestamp: new Date(), instanceId: `run-${waiting.length}` }
    waiting.push(() => new Run({} as never, env).run(event as never, fakeStep().step))
    return {} as never
  }
  const runs: Runs = { InboundEmail: { create: start(InboundEmail) }, HumanRelay: { create: start(HumanRelay) } }
  const context: Context = { env, runs }

  return {
    context,
    codes,
    waiting,
    fetch: (path: string, init?: RequestInit) => respond(new Request(`https://beta.example${path}`, init), page, env, answerMail(context)),
    async settle() {
      while (waiting.length > 0) codes.push(await waiting.shift()!())
    },
  }
}
