import { expect, type Page, type Route } from "@playwright/test"

import { text } from "./dictionary"

export const t = (key: string) => text("en", "assistant", key)
/** Invented keys in the form of each provider. */
const KEYS = { openrouter: `sk-or-v1-${"5e".repeat(32)}`, gateway: `vck_${"5e".repeat(24)}` }
export const launcher = (page: Page) => page.locator("[data-slot='agent-launcher']")
export const panel = (page: Page) => page.getByRole("dialog", { name: t("panel.title") })

/** The browser calls OpenRouter cross-origin, so the mocked answers carry CORS headers, preflights included. */
export const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" }
export const preflight = (route: Route) => route.request().method() === "OPTIONS" && route.fulfill({ status: 204, headers: CORS })

/** OpenRouter's check of a key: valid, with a limit and an expiry. */
export async function mockKeyCheck(page: Page) {
  await page.route("https://openrouter.ai/api/v1/key", async (route) => {
    if (await preflight(route)) return
    await route.fulfill({ headers: CORS, json: { data: { limit: 5, limit_remaining: 5, limit_reset: "monthly", usage: 0, expires_at: "2026-12-31T00:00:00Z" } } })
  })
}

/** The AI Gateway's check of a key: the balance of its account. */
export async function mockCredits(page: Page) {
  await page.route("https://ai-gateway.vercel.sh/**", async (route) => {
    if (await preflight(route)) return
    await route.fulfill({ headers: CORS, json: { balance: "5.00", total_used: "0.00" } })
  })
}

/** Opens the panel, connects an invented key for this tab only, and returns to the chat. */
export async function connect(page: Page, provider: keyof typeof KEYS) {
  await launcher(page).click()
  await expect(panel(page)).toBeVisible()
  await panel(page).getByRole("radio", { name: new RegExp(t(`providers.${provider}`)) }).check()
  await panel(page).getByLabel(t("setup.key.label")).fill(KEYS[provider])
  await expect(panel(page).getByRole("button", { name: t("setup.use") })).toBeDisabled()
  await panel(page).getByRole("checkbox", { name: t("notice.ack") }).check()
  await panel(page).getByRole("button", { name: t("setup.use") }).click()
  await expect(panel(page).getByText(t("setup.active").split(":")[0])).toBeVisible()
  await panel(page).getByRole("button", { name: t("panel.back") }).click()
}

export const connectOpenRouter = (page: Page) => connect(page, "openrouter")
