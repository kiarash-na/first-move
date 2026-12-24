import { describe, expect, it } from "vitest"
import { pageGroup, sameDocument } from "./page-group"
import { sitePages } from "./site-pages"

describe("pageGroup", () => {
  it.each([
    ["/en", "website"],
    ["/de/", "website"],
    ["/en/docs", "docs"],
    ["/de/docs/quick-check", "docs"],
    ["/en/privacy", "docs"],
    ["/en/mail/confirm", "docs"],
    ["/de/presentation", "presentation"],
    ["/en/dashboard/quick-check/area", "dashboard"],
    ["/en/nope", null],
    ["/fr/docs", null],
    ["/", null],
  ])("%s → %s", (path, group) => {
    expect(pageGroup(path)).toBe(group)
  })

  it("knows the group of every page of the site", () => {
    for (const path of sitePages()) expect(pageGroup(path), path).not.toBeNull()
  })
})

describe("sameDocument", () => {
  it("keeps the document inside a group, in both languages, and never between groups", () => {
    expect(sameDocument("/en/docs", "/de/privacy")).toBe(true)
    expect(sameDocument("/en", "/de")).toBe(true)
    expect(sameDocument("/en", "/en/dashboard")).toBe(false)
    expect(sameDocument("/en/nope", "/en/nope")).toBe(false)
  })
})
