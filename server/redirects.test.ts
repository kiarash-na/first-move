// @vitest-environment node
import { describe, expect, it } from "vitest"
import { localeRedirect, tidyRedirect } from "./redirects"

const ORIGIN = "http://localhost:3000"

function redirect(path: string, headers: Record<string, string> = {}): Response | null {
  const request = new Request(ORIGIN + path, { headers })
  return localeRedirect(request, new URL(request.url))
}

describe("which paths get a language", () => {
  it.each(["/", "/dashboard", "/dashboard/overview", "/docs/intro", "/english", "/deutsch", "/apiary", "/api-docs"])("%s does", (path) => {
    expect(redirect(path)?.status).toBe(307)
  })

  it.each(["/en", "/de", "/en/dashboard", "/de/docs/a/b", "/assets/chunk.js", "/icon.svg", "/favicon.ico", "/apple-icon", "/api", "/api/mail/inbound", "/api/mail/confirm"])(
    "%s keeps its address",
    (path) => {
      expect(redirect(path)).toBeNull()
    },
  )
})

describe("language redirect", () => {
  it("sends / to /de by default and stores the choice (D-67)", () => {
    const response = redirect("/")
    expect(response?.headers.get("Location")).toBe(`${ORIGIN}/de`)
    expect(response?.headers.get("Set-Cookie")).toBe("NEXT_LOCALE=de; Path=/; Max-Age=31536000; SameSite=lax")
  })

  it("does not follow the browser language, and keeps path and query", () => {
    const response = redirect("/dashboard/overview?x=1", { "accept-language": "en-US,en;q=0.9" })
    expect(response?.headers.get("Location")).toBe(`${ORIGIN}/de/dashboard/overview?x=1`)
    expect(response?.headers.get("Set-Cookie")).toContain("NEXT_LOCALE=de;")
  })

  it("follows a saved English choice", () => {
    const response = redirect("/", { "accept-language": "de-DE", cookie: "a=b; NEXT_LOCALE=en" })
    expect(response?.headers.get("Location")).toBe(`${ORIGIN}/en`)
    expect(response?.headers.get("Set-Cookie")).toContain("NEXT_LOCALE=en;")
  })

  it("ignores an unsupported cookie value", () => {
    expect(redirect("/docs", { cookie: "NEXT_LOCALE=fr" })?.headers.get("Location")).toBe(`${ORIGIN}/de/docs`)
  })
})

describe("one address per page", () => {
  const tidy = (path: string) => tidyRedirect(new URL(ORIGIN + path))

  it.each([
    ["/en/docs/", "/en/docs"],
    ["/a/b/c/?x=1", "/a/b/c?x=1"],
    ["/en//docs", "/en/docs"],
    ["//evil.example", "/evil.example"],
  ])("%s → %s", (path, target) => {
    const response = tidy(path)
    expect(response?.status).toBe(308)
    expect(response?.headers.get("Location")).toBe(ORIGIN + target)
  })

  it.each(["/", "/en", "/en/docs/quick-check"])("%s stays", (path) => {
    expect(tidy(path)).toBeNull()
  })
})
