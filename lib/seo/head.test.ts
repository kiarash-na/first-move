import { describe, expect, it } from "vitest"
import { resolveHead } from "./head"
import { publicMetadata } from "./metadata"
import type { PageMetadata } from "./page-metadata"

const BASE = "https://www.firstmove.energy"
const layout: PageMetadata = { title: { default: "First Move", template: "%s · First Move" }, description: "Slogan" }

/** The tags as text, in order: `og:title=Docs`, `canonical=https://…`. */
function lines(chain: PageMetadata[], lang: "en" | "de" = "en"): string[] {
  return resolveHead(chain, lang).tags.map((tag) => (tag.tag === "link" ? `${tag.rel}${tag.hrefLang ? `[${tag.hrefLang}]` : ""}=${tag.href}` : `${tag.name ?? tag.property}=${tag.content}`))
}

describe("resolveHead", () => {
  it("puts a page's title into its layout's template, and falls back to the layout's own", () => {
    expect(resolveHead([layout, { title: "Docs" }], "en").title).toBe("Docs · First Move")
    expect(resolveHead([layout, {}], "en").title).toBe("First Move")
    expect(resolveHead([{ title: "Landing" }], "en").title).toBe("Landing")
  })

  it("writes the tags of a public page in the order the site has always had", () => {
    const names = lines([layout, { title: "Docs", description: "All about it", ...publicMetadata("en", "/docs", "First Move") }]).map((line) => line.split("=")[0])
    expect(names).toEqual([
      "description",
      "canonical",
      "alternate[en]",
      "alternate[de]",
      "alternate[x-default]",
      "og:title",
      "og:description",
      "og:url",
      "og:site_name",
      "og:locale",
      "og:image",
      "og:image:width",
      "og:image:height",
      "og:image:alt",
      "og:locale:alternate",
      "og:type",
      "twitter:card",
      "twitter:title",
      "twitter:description",
      "twitter:image",
      "twitter:image:alt",
      "twitter:image:width",
      "twitter:image:height",
    ])
  })

  it("lets the cards take the page's title, description and the picture of its language", () => {
    const tags = lines([layout, { title: "Doku", description: "Alles dazu", ...publicMetadata("de", "/docs", "First Move") }], "de")
    expect(tags).toEqual(expect.arrayContaining(["og:title=Doku · First Move", "twitter:description=Alles dazu", `og:image=${BASE}/de/opengraph-image`, `canonical=${BASE}/de/docs`]))
  })

  it("gives a page without cards of its own the share picture, and its robots rule", () => {
    const tags = lines([{ ...layout, robots: { index: false, follow: false } }, { title: "Overview" }])
    expect(tags).toEqual(expect.arrayContaining(["robots=noindex, nofollow", `og:image=${BASE}/en/opengraph-image`, "og:image:type=image/png", "twitter:card=summary_large_image"]))
    expect(tags.some((line) => line.startsWith("canonical"))).toBe(false)
  })
})
