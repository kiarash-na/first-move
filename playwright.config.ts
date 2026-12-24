import { defineConfig, devices } from "@playwright/test"

import { noticeDismissed } from "./e2e/support/notice"

/**
 * E2E against a production build (Playwright guide). Chromium comes preinstalled
 * (PLAYWRIGHT_BROWSERS_PATH); `@playwright/test` is pinned to match it.
 * Set E2E_PORT when several worktrees run e2e at once (D-35).
 */
const port = Number(process.env.E2E_PORT ?? 3100)
const baseURL = `http://localhost:${port}`

const loginPort = port + 1000
const login = `http://localhost:${loginPort}`
const invented = (fill: number, length = 32) => Buffer.alloc(length, fill).toString("base64")

/** `MAILBOX=on pnpm test:e2e` builds the site with its mailboxes and runs their tests alone. */
const mailbox = process.env.MAILBOX === "on"
const MAILBOX_SPECS = ["**/mailbox.spec.ts", "**/mail-confirm.spec.ts"]

/** The settings of the beta's mail agent, all invented: no email is sent and no model asked (mailbox.spec.ts). */
const MAIL_AGENT = {
  ACCESS_ISSUER: login,
  ACCESS_AUDIENCE: "e2e",
  RESEND_API_KEY: "re_invented",
  RESEND_WEBHOOK_SECRET: `whsec_${invented(4, 24)}`,
  EMAIL_AGENT_HASH_SECRET: invented(1),
  EMAIL_AGENT_STATE_KEY: invented(2),
  EMAIL_CONFIRM_SECRET: invented(3),
}

export default defineConfig({
  testDir: "./e2e",
  ...(mailbox ? { testMatch: MAILBOX_SPECS } : { testIgnore: MAILBOX_SPECS }),
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    // The cookie notice starts dismissed, so it never covers what a test clicks (legal.spec.ts opts out).
    storageState: noticeDismissed(baseURL),
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // The site runs with its public address, whatever branch the tests run on.
      command: `pnpm build && pnpm start --port ${port} --strictPort`,
      env: { SITE_URL: "https://www.firstmove.energy", NOINDEX: "false", MAILBOX: mailbox ? "on" : "", ...(mailbox ? MAIL_AGENT : {}) },
      url: baseURL + "/en",
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
    ...(mailbox ? [{ command: `node e2e/support/login-server.mjs ${loginPort} ${MAIL_AGENT.ACCESS_AUDIENCE}`, url: `${login}/token`, reuseExistingServer: !process.env.CI }] : []),
  ],
})
