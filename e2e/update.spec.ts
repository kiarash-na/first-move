import type { Page } from "@playwright/test"

import { docHref } from "../lib/docs/pages"
import { START_MS } from "../lib/navigation/reload-guard"
import { connect, mockCredits, mockKeyCheck, panel, t } from "./support/assistant"
import { text } from "./support/dictionary"
import { openExample, settle } from "./support/session"
import { expect, test } from "./support/test"

/** Makes the pages of a tab look open for a while: past their first seconds, a reload would disturb somebody. */
const openForAWhile = (page: Page) =>
  page.addInitScript((age) => {
    const now = performance.now.bind(performance)
    performance.now = () => now() + age
  }, START_MS)

/** Counts the documents a tab loads, and takes files away as an update of the site does. */
async function watch(page: Page) {
  const seen = { documents: 0, missing: 0 }
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.method() === "GET") seen.documents++
  })
  /** `until`: the document from which on the files are there again. */
  const takeAway = (files: RegExp, until = 2) =>
    page.route(files, (route) => {
      if (seen.documents >= until) return route.continue()
      seen.missing++
      return route.fulfill({ status: 404, contentType: "text/plain", body: "Not Found" })
    })
  return { seen, takeAway }
}

const SCRIPT = /\/assets\/index-[^/]+\.js$/
const STYLE = /\/assets\/index-[^/]+\.css$/
const SCENE = /\/assets\/districtWorld-[^/]+\.js$/

test.describe("a page whose files are gone after an update", () => {
  for (const [name, files] of Object.entries({ "its script": SCRIPT, "its style": STYLE, "its 3D scene": SCENE })) {
    test(`the home page without ${name} reloads once and is complete`, async ({ page }) => {
      const { seen, takeAway } = await watch(page)
      await takeAway(files)
      await page.goto("/en", { waitUntil: "commit" })
      await expect.poll(() => seen.documents, { timeout: 15_000 }).toBe(2)
      await expect(page.locator("canvas").first()).toBeVisible({ timeout: 15_000 })
      expect(await page.evaluate(() => getComputedStyle(document.body).margin)).toBe("0px")
      expect(seen.documents).toBe(2)
    })
  }

  test("a file that stays away makes no loop, and the text stays readable", async ({ page }) => {
    const { seen, takeAway } = await watch(page)
    await takeAway(SCRIPT, Infinity)
    await page.goto("/en", { waitUntil: "commit" })
    await expect.poll(() => seen.documents, { timeout: 15_000 }).toBe(2)
    await page.waitForLoadState("load")
    await page.waitForTimeout(1_500)
    expect(seen.documents).toBe(2)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  })

  test("an open tab stays as it is until a link is used, which then opens the new version", async ({ page }) => {
    await openForAWhile(page)
    const { seen, takeAway } = await watch(page)
    await takeAway(/\/assets\/reference-cases-[^/]+\.js$/)
    await page.goto(docHref("en", "quick-check"))
    const link = page.getByRole("navigation", { name: text("en", "docs", "nav.label") }).getByRole("link", { name: text("en", "docs", "pages.reference-cases.title") })
    await expect(link).toBeVisible()
    await expect.poll(() => seen.missing).toBeGreaterThan(0)
    await page.waitForTimeout(1_000)
    expect(seen.documents).toBe(1)

    await link.click()
    await expect(page).toHaveURL(/\/en\/docs\/reference-cases$/)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text("en", "docs", "pages.reference-cases.title"))
    expect(seen.documents).toBe(2)
  })

  test.describe("a dashboard page in use", () => {
    const PART = /\/assets\/calc-explanation-[^/]+\.js$/
    const explain = (page: Page) => page.locator("main").getByRole("button", { name: text("en", "calc", "ui.title") }).first()

    /** An example project on the first Quick Check step, open for a while. */
    async function work(page: Page) {
      await openExample(page, "en")
      await page.goto("/en/dashboard/quick-check/area")
      await settle(page)
    }

    test("stays when only the pointer passes a part that is gone, and reloads when it is opened", async ({ page }) => {
      await openForAWhile(page)
      await work(page)
      const { seen, takeAway } = await watch(page)
      await takeAway(PART, 1)
      await explain(page).hover()
      await expect.poll(() => seen.missing).toBe(1)
      await page.waitForTimeout(500)
      expect(seen.documents).toBe(0)
      await explain(page).click()
      await expect.poll(() => seen.documents).toBe(1)
    })

    test("reloads for a click while the file is still on its way", async ({ page }) => {
      await openForAWhile(page)
      await work(page)
      const { seen } = await watch(page)
      await page.route(PART, async (route) => {
        if (seen.documents > 0) return route.continue()
        seen.missing++
        await new Promise((resolve) => setTimeout(resolve, 600))
        await route.fulfill({ status: 404, contentType: "text/plain", body: "Not Found" })
      })
      await explain(page).click()
      expect(seen.documents).toBe(0)
      await expect.poll(() => seen.documents).toBe(1)
      expect(seen.missing).toBeGreaterThan(0)
    })

    for (const provider of ["openrouter", "gateway"] as const) {
      test(`never loses a key and an unsent message: the part that is gone stays empty, all else works (${provider})`, async ({ page }) => {
        await openForAWhile(page)
        await work(page)
        await mockKeyCheck(page)
        await mockCredits(page)
        await connect(page, provider)
        const message = panel(page).getByLabel(t("chat.label"))
        await message.fill("We now have")
        const { seen, takeAway } = await watch(page)
        await takeAway(PART, 1)
        await explain(page).hover()
        await expect.poll(() => seen.missing).toBeGreaterThan(0)
        await page.waitForTimeout(500)
        await explain(page).click()
        await page.waitForTimeout(1_000)
        expect(seen.documents).toBe(0)
        await expect(message).toHaveValue("We now have")
        await expect(page.locator("[data-field='buildings.total'] input")).toBeVisible()
      })
    }
  })
})
