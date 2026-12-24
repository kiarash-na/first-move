import type { Page } from "@playwright/test"

import { docHref } from "../lib/docs/pages"
import { START_MS } from "../lib/navigation/reload-guard"
import { text } from "./support/dictionary"
import { expect, test } from "./support/test"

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
    // Past the first seconds of a page, in which a reload disturbs nobody.
    await page.addInitScript((age) => {
      const now = performance.now.bind(performance)
      performance.now = () => now() + age
    }, START_MS)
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
})
