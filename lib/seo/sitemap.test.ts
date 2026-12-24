// @vitest-environment node
import { describe, expect, it } from "vitest"
import { sitemapRows, sitemapXml } from "./sitemap"

const BASE = "https://www.firstmove.energy"

describe("sitemap.xml", () => {
  const rows = sitemapRows()
  const urls = rows.map((row) => row.url)

  it("lists every public page in both locales", () => {
    // landing + 9 docs pages + presentation + 6 legal pages, times en and de
    expect(rows).toHaveLength(2 * 17)
    expect(urls).toContain(`${BASE}/en`)
    expect(urls).toContain(`${BASE}/de`)
    expect(urls).toContain(`${BASE}/de/docs/quick-check`)
    expect(urls).toContain(`${BASE}/en/docs/email-agent`)
    expect(urls).toContain(`${BASE}/de/presentation`)
    expect(urls).toContain(`${BASE}/en/privacy`)
  })

  it("keeps the app, the API and consent confirm out", () => {
    expect(urls.some((url) => url.includes("dashboard") || url.includes("/api/") || url.includes("mail/confirm"))).toBe(false)
  })

  it("names the hreflang alternates of every row", () => {
    for (const row of rows) {
      expect(Object.keys(row.languages)).toEqual(["en", "de", "x-default"])
    }
    const landing = rows.find((row) => row.url === `${BASE}/de`)
    expect(landing?.languages).toMatchObject({ en: `${BASE}/en`, de: `${BASE}/de`, "x-default": `${BASE}/de` })
    expect(landing?.priority).toBe(1)
  })

  it("writes a row with its address, its languages and its priority", () => {
    const xml = sitemapXml()
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset /)
    expect(xml.match(/<url>/g)).toHaveLength(rows.length)
    expect(xml).toContain(
      [
        "<url>",
        `<loc>${BASE}/de/privacy</loc>`,
        `<xhtml:link rel="alternate" hreflang="en" href="${BASE}/en/privacy" />`,
        `<xhtml:link rel="alternate" hreflang="de" href="${BASE}/de/privacy" />`,
        `<xhtml:link rel="alternate" hreflang="x-default" href="${BASE}/de/privacy" />`,
        "<priority>0.2</priority>",
        "</url>",
      ].join("\n"),
    )
  })
})
