import type { Page } from "@playwright/test"

import { MAILBOX_SETUP, MAILBOXES, OPERATOR } from "../lib/legal/operator"
import { sitemapRows } from "../lib/seo/sitemap"
import { axeViolations } from "./support/axe"
import { text, type Lang } from "./support/dictionary"
import { expect, test } from "./support/test"

/**
 * Both mailboxes are inactive (`config/target.ts`): the Worker has no endpoint for them, and
 * wherever an address stands it carries the tag "Currently inactive". `MAILBOX=on` runs the tests
 * of the mail agent instead (playwright.config.ts).
 */

const THEME_KEY = "first-move:theme"
const TOKEN = "v1.AAAAAAAAAAAAAAAAAAAAAA.1999999999.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
const LANGS: Lang[] = ["en", "de"]

const tag = (page: Page, lang: Lang, address: string = OPERATOR.emailAgent) =>
  page.getByRole("button", { name: `${text(lang, "common", "mailbox.inactive")}: ${address}` }).first()
const bubble = (page: Page) => page.locator(".mailbox-tag__bubble")
const site = (page: Page) => bubble(page).getByRole("link", { name: MAILBOX_SETUP.name, exact: true })
const mail = (page: Page) => bubble(page).getByRole("link", { name: OPERATOR.email })

test("the Worker answers 404 for the mail endpoints and has no outbox", async ({ request }) => {
  for (const endpoint of ["/api/mail/inbound", "/api/mail/confirm"]) {
    for (const response of [await request.get(endpoint), await request.post(endpoint, { data: { token: TOKEN } })]) {
      expect(response.status(), endpoint).toBe(404)
      expect(await response.text()).toBe("Not Found")
    }
  }
  expect((await request.get("/en/outbox")).status()).toBe(404)
  expect((await request.get("/outbox")).status()).toBe(404)
  expect((await request.post("/outbox", { form: { from: "maya@example.com" } })).status()).toBeGreaterThanOrEqual(400)
})

for (const lang of LANGS) {
  test(`every address of a mailbox carries its tag, and none is a mail link (${lang})`, async ({ page }) => {
    test.setTimeout(120_000)
    const paths = [...sitemapRows().map(({ url }) => new URL(url).pathname).filter((path) => path.split("/")[1] === lang), `/${lang}/mail/confirm`]
    const shown: string[] = []
    for (const path of paths) {
      await page.goto(path, { waitUntil: "domcontentloaded" })
      const { bare, tagged, links } = await page.evaluate((addresses) => {
        const found = { bare: [] as string[], tagged: 0, links: document.querySelectorAll('a[href*="@mail.firstmove.energy"]').length }
        const walk = (element: Element) => {
          if (element.matches("script, style, .mailbox-tag") || !addresses.some((address) => element.textContent!.includes(address))) return
          const inner = [...element.children].filter((child) => !child.matches(".mailbox-tag") && addresses.some((address) => child.textContent!.includes(address)))
          if (inner.length > 0) return inner.forEach(walk)
          // On the slide the address is drawn in two tones, one element deeper.
          const next = element.nextElementSibling ?? element.parentElement!.nextElementSibling
          if (next?.matches(".mailbox-tag")) found.tagged++
          else found.bare.push(element.outerHTML.slice(0, 200))
        }
        walk(document.body)
        return found
      }, MAILBOXES)
      expect(bare, path).toEqual([])
      expect(links, path).toBe(0)
      if (tagged > 0) shown.push(path)
    }
    expect(shown.sort()).toEqual(["ai", "docs/data-and-privacy", "docs/email-agent", "imprint", "mail/confirm", "presentation", "privacy"].map((path) => `/${lang}/${path}`))
  })

  test(`the tag opens under the mouse and lets it reach the links (${lang})`, async ({ page }) => {
    await page.goto(`/${lang}/imprint`)
    await tag(page, lang).hover()
    await expect(bubble(page)).toContainText(text(lang, "common", "mailbox.why"))
    await expect(mail(page)).toHaveAttribute("href", `mailto:${OPERATOR.email}`)
    await expect(site(page)).toHaveAttribute("href", MAILBOX_SETUP.url)
    await site(page).hover()
    await page.waitForTimeout(400)
    await expect(site(page)).toBeVisible()
    await page.mouse.move(5, 5)
    await expect(bubble(page)).toHaveCount(0)
  })

  test(`an old confirm link says that there is nothing to confirm (${lang})`, async ({ page }) => {
    const posts: string[] = []
    page.on("request", (request) => request.method() === "POST" && posts.push(request.url()))
    const response = await page.goto(`/${lang}/mail/confirm#t=${TOKEN}`)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text(lang, "mail", "confirm.inactive.title"))
    await expect(page.getByText(text(lang, "mail", "confirm.inactive.lead"))).toBeVisible()
    await expect(tag(page, lang)).toBeVisible()
    await expect(page.getByRole("checkbox")).toHaveCount(0)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow")
    expect(posts).toEqual([])
  })
}

test("the keyboard opens the tag, walks through its links, and Esc closes it", async ({ page }) => {
  await page.goto("/en/imprint")
  await page.getByRole("main").getByRole("link", { name: OPERATOR.email }).focus()
  await page.keyboard.press("Tab")
  const first = tag(page, "en", OPERATOR.emailHuman)
  await expect(first).toBeFocused()
  await expect(bubble(page)).toBeVisible()
  await page.keyboard.press("Tab")
  await expect(site(page)).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(mail(page)).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(bubble(page)).toHaveCount(0)
  await expect(first).toBeFocused()

  // The next Tab leads to the next tag, whose bubble takes over.
  await page.keyboard.press("Tab")
  await expect(tag(page, "en")).toBeFocused()
  await expect(bubble(page)).toHaveCount(1)
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })

  test("a tap opens the tag inside the screen, its links can be tapped, and a tap beside it closes it", async ({ page }) => {
    for (const path of ["/de/imprint", "/de/docs/email-agent", "/de/presentation#6"]) {
      await page.goto(path)
      await tag(page, "de").tap()
      await expect(bubble(page), path).toBeVisible()
      const box = (await bubble(page).boundingBox())!
      expect(box.x, path).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, path).toBeLessThanOrEqual(375)
      for (const link of [site(page), mail(page)]) {
        const hit = await link.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        })
        expect(hit, path).toBe(true)
      }
      await page.getByRole("heading", { level: path.includes("presentation") ? 2 : 1 }).filter({ visible: true }).tap()
      await expect(bubble(page), path).toHaveCount(0)
    }
  })
})

test("with reduced motion the lever stays where it is", async ({ page }) => {
  const lever = () => page.locator(".valve__lever").first().evaluate((element) => getComputedStyle(element).transform)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/en/imprint")
  await tag(page, "en", OPERATOR.emailHuman).hover()
  await expect(bubble(page)).toBeVisible()
  await page.waitForTimeout(500)
  expect(await lever()).toBe("none")
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await expect.poll(lever).not.toBe("none")
})

for (const theme of ["dark", "light"] as const) {
  test(`axe finds nothing on the confirm page and in an open tag (${theme})`, async ({ page }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [THEME_KEY, theme])
    for (const path of ["/en/mail/confirm", "/de/imprint"]) {
      await page.goto(path)
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
      await tag(page, path.slice(1, 3) as Lang).click()
      await expect(bubble(page)).toBeVisible()
      await page.waitForTimeout(400)
      expect(await axeViolations(page), path).toEqual([])
    }
  })
}
