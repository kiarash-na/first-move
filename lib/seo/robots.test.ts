// @vitest-environment node
import { describe, expect, it } from "vitest"
import { disallowedPaths, robotsTxt } from "./robots"

describe("robots.txt", () => {
  it("allows the public pages and keeps the app, the API and consent confirm out", () => {
    expect(disallowedPaths()).toEqual(["/en/dashboard", "/en/mail/confirm", "/de/dashboard", "/de/mail/confirm", "/api/"])
    const lines = robotsTxt().split("\n")
    expect(lines.slice(0, 2)).toEqual(["User-Agent: *", "Allow: /"])
    expect(lines.filter((line) => line.startsWith("Disallow: "))).toEqual(disallowedPaths().map((path) => `Disallow: ${path}`))
  })

  it("points at the sitemap on the canonical host", () => {
    expect(robotsTxt()).toMatch(/\n\nSitemap: https:\/\/www\.firstmove\.energy\/sitemap\.xml\n$/)
  })
})
