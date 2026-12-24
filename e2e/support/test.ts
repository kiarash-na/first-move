import { test as base, type Page } from "@playwright/test"

/**
 * Waits until React has taken over the finished page. The browser says "loaded" a moment earlier,
 * and a click in between does nothing.
 */
async function ready(page: Page) {
  await page.waitForFunction(() => Object.keys(document.documentElement).some((key) => key.startsWith("__reactFiber$")))
}

/** Playwright's `test`, whose page is ready to use after `goto` and `reload`. */
export const test = base.extend({
  page: async ({ page, javaScriptEnabled }, run) => {
    if (javaScriptEnabled !== false) {
      const { goto, reload } = page
      page.goto = async (...args) => {
        const response = await goto.apply(page, args)
        if (response?.headers()["content-type"]?.startsWith("text/html") && args[1]?.waitUntil !== "commit") await ready(page)
        return response
      }
      page.reload = async (...args) => {
        const response = await reload.apply(page, args)
        await ready(page)
        return response
      }
    }
    await run(page)
  },
})

export { expect } from "@playwright/test"
