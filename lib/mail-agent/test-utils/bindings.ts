import type { D1Database } from "@cloudflare/workers-types"
import type { MailBindings } from "../bindings"
import { fakeAi } from "./fake-ai"

const key = (fill: number) => Buffer.alloc(32, fill).toString("base64")

/** What a complete Worker offers the mail agent, in the sandbox with fake models unless a test changes it. */
export function testBindings(DB: D1Database, overrides: Record<string, unknown> = {}): MailBindings {
  return {
    DB,
    AI: fakeAi().ai,
    SITE_URL: "https://beta.example",
    EMAIL_AGENT_ENABLED: "true",
    EMAIL_HUMAN_RELAY_ENABLED: "true",
    EMAIL_AGENT_SANDBOX: "true",
    EMAIL_AGENT_MODELS: "fake",
    EMAIL_AGENT_ADDRESS: "agent@mail.firstmove.energy",
    EMAIL_AGENT_ADMIN_ADDRESS: "admin@example.com",
    RESEND_API_KEY: "re_test_only",
    RESEND_WEBHOOK_SECRET: `whsec_${Buffer.alloc(24, 9).toString("base64")}`,
    RESEND_AGENT_INBOX_ID: "sandbox-agent",
    AI_GATEWAY_ID: "test-gateway",
    EMAIL_AGENT_HASH_SECRET: key(1),
    EMAIL_AGENT_STATE_KEY: key(2),
    EMAIL_CONFIRM_SECRET: key(3),
    ...overrides,
  }
}
