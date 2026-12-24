// @vitest-environment node
import { describe, expect, it } from "vitest"
import { describeSite } from "./site"

describe("describeSite", () => {
  it("names the pages and the text files of a build", () => {
    const { pages, files } = describeSite(true)
    expect(pages).toContain("/en/docs/quick-check")
    expect(Object.keys(files)).toEqual(["robots.txt", "sitemap.xml", "_headers"])
    expect(files._headers).toContain("X-Robots-Tag: noindex")
    expect(describeSite(false).files._headers).not.toContain("X-Robots-Tag")
  })
})
