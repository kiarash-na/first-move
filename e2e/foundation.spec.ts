import { expect, test } from "./support/test"

import { text } from "./support/dictionary"

test.describe("locale routing (PLAN-DASH-01)", () => {
  test("/ redirects to /de by default and stores the choice (D-67)", async ({ page, context }) => {
    await page.goto("/")
    await expect(page).toHaveURL(/\/de$/)
    await expect(page.locator("html")).toHaveAttribute("lang", "de")
    const cookies = await context.cookies()
    expect(cookies.find((c) => c.name === "NEXT_LOCALE")?.value).toBe("de")
  })

  test("/ ignores the browser language", async ({ browser }) => {
    const context = await browser.newContext({ locale: "en-US" })
    const page = await context.newPage()
    await page.goto("/")
    await expect(page).toHaveURL(/\/de$/)
    await context.close()
  })

  test("/ follows a saved English choice", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "NEXT_LOCALE", value: "en", url: baseURL! }])
    await page.goto("/")
    await expect(page).toHaveURL(/\/en$/)
    await expect(page.locator("html")).toHaveAttribute("lang", "en")
  })

  test("/de renders the landing in dark", async ({ page }) => {
    await page.goto("/de")
    await expect(page.locator("html")).toHaveAttribute("lang", "de")
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
    await expect(page.locator(".site-shell")).toBeVisible()
  })

  test("unknown URLs show the global 404", async ({ page }) => {
    const response = await page.goto("/en/does-not-exist")
    expect(response?.status()).toBe(404)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  })
})

test.describe("dashboard shell", () => {
  test("renders in dark and switches to light, and the choice survives a reload", async ({ page }) => {
    await page.goto("/en/dashboard")
    const html = page.locator("html")
    await expect(html).toHaveAttribute("data-theme", "dark")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

    await page.getByRole("button", { name: "Switch to light theme" }).click()
    await expect(html).toHaveAttribute("data-theme", "light")

    await page.reload()
    await expect(html).toHaveAttribute("data-theme", "light")
    await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible()
  })

  test("the language switch keeps the page and sets NEXT_LOCALE", async ({ page, context }) => {
    await page.goto("/en/dashboard")
    await page.getByRole("link", { name: "Deutsch" }).click()
    await expect(page).toHaveURL(/\/de\/dashboard$/)
    await expect(page.locator("html")).toHaveAttribute("lang", "de")
    const cookies = await context.cookies()
    expect(cookies.find((c) => c.name === "NEXT_LOCALE")?.value).toBe("de")
  })
})

test.describe("docs", () => {
  test("the index shows the introduction", async ({ page }) => {
    await page.goto("/de/docs")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text("de", "docs", "pages.index.title"))
  })

  // `ensureStatic = "navigation"` makes the first request for an unlisted slug wait for the
  // complete page, so it answers 404 (not a 200 App Shell).
  test("an unknown slug shows the localized 404", async ({ page }) => {
    const response = await page.goto(`/de/docs/missing-${Date.now()}`)
    expect(response?.status()).toBe(404)
    await expect(page.getByRole("heading", { level: 1, name: "Seite nicht gefunden" })).toBeVisible()
    // Every copy of the robots tag on a 404 must say noindex.
    const robots = await page.locator('meta[name="robots"]').evaluateAll((tags) => tags.map((t) => t.getAttribute("content")))
    expect(robots.length).toBeGreaterThan(0)
    expect(robots.every((content) => content === "noindex")).toBe(true)
  })

  test("an address with ^ shows the 404, and is not sent to itself again and again", async ({ page }) => {
    const response = await page.goto("/en/docs^")
    expect(response?.status()).toBe(404)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  })
})
