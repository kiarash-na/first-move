// @vitest-environment node
import { describe, expect, it } from "vitest"
import { headersFile } from "./headers-file"
import { securityHeaders } from "./security-headers"

interface Rule {
  path: RegExp
  lines: string[]
}

/** Reads the file as Cloudflare does: a path, then its indented lines. */
function parse(file: string): Rule[] {
  return file
    .trim()
    .split("\n\n")
    .map((block) => {
      const [path, ...lines] = block.split("\n")
      return { path: new RegExp(`^${path.replace("*", ".*")}$`), lines: lines.map((line) => line.trim()) }
    })
}

/** The headers of a path: every matching rule in order, `!` takes a header away, a repeated one is joined. */
function headersOf(path: string, noindex = false): Record<string, string> {
  const headers: Record<string, string> = {}
  for (const rule of parse(headersFile(noindex))) {
    if (!rule.path.test(path)) continue
    for (const line of rule.lines) {
      if (line.startsWith("! ")) {
        delete headers[line.slice(2)]
        continue
      }
      const at = line.indexOf(": ")
      const name = line.slice(0, at)
      headers[name] = headers[name] ? `${headers[name]}, ${line.slice(at + 2)}` : line.slice(at + 2)
    }
  }
  return headers
}

describe("_headers", () => {
  it.each(["/en", "/de/docs/quick-check", "/en/dashboard", "/de/dashboard/quick-check/area", "/en/dashboards"])("gives the file %s the same headers the Worker would send", (path) => {
    expect(headersOf(path)).toEqual(securityHeaders(path, false))
    expect(headersOf(path, true)).toEqual(securityHeaders(path, true))
  })

  it("lets only files with a hash in their name stay for a year", () => {
    expect(headersOf("/assets/index-CBvEMZRB.js")["Cache-Control"]).toBe("public, max-age=31536000, immutable")
    for (const path of ["/en", "/icon.svg", "/apple-icon", "/en/opengraph-image"]) expect(headersOf(path)).not.toHaveProperty("Cache-Control")
  })

  it("names the type of the images whose address has no ending", () => {
    for (const path of ["/apple-icon", "/en/opengraph-image", "/de/opengraph-image"]) expect(headersOf(path)["Content-Type"]).toBe("image/png")
  })
})
