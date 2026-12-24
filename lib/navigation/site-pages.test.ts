// @vitest-environment node
import { describe, expect, it } from "vitest"
import { dashboardHref, DASHBOARD_ROUTES } from "@/lib/dashboard/routes"
import { sitemapRows } from "@/lib/seo/sitemap"
import { sitePages } from "./site-pages"

describe("sitePages", () => {
  const pages = sitePages()

  it("lists every page once, as often in English as in German", () => {
    expect(new Set(pages).size).toBe(pages.length)
    expect(pages.filter((path) => path.startsWith("/en")).map((path) => path.replace("/en", "/de"))).toEqual(pages.filter((path) => path.startsWith("/de")))
  })

  it("holds every page of the sitemap, every dashboard page and the mail confirm page", () => {
    for (const { url } of sitemapRows()) expect(pages).toContain(new URL(url).pathname)
    for (const route of DASHBOARD_ROUTES) expect(pages).toContain(dashboardHref("de", route))
    expect(pages).toContain("/en/mail/confirm")
  })
})
