import type { AnyRouter } from "@tanstack/react-router"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { navigate, pathOf, staysInDocument } from "./navigate"

const assign = vi.fn()
const original = window.location

function fakeRouter(pathname: string, matches: unknown = [{ status: "success" }]) {
  return { state: { location: { pathname } }, preloadRoute: vi.fn(async () => matches), navigate: vi.fn(async () => {}) }
}
const go = (router: ReturnType<typeof fakeRouter>, ...args: [string, { scroll?: boolean }?]) => navigate(router as unknown as AnyRouter, ...args)

beforeEach(() => {
  Object.defineProperty(window, "location", { configurable: true, value: { ...original, assign } })
})
afterEach(() => {
  Object.defineProperty(window, "location", { configurable: true, value: original })
  assign.mockReset()
})

describe("pathOf", () => {
  it("drops the query and the hash", () => {
    expect(pathOf("/en/docs?a=1#b")).toBe("/en/docs")
    expect(pathOf("/en#b?c")).toBe("/en")
  })
})

describe("staysInDocument", () => {
  it("is true only for a path of the same group", () => {
    const router = fakeRouter("/en/docs") as unknown as AnyRouter
    expect(staysInDocument(router, "/de/docs/quick-check#top")).toBe(true)
    expect(staysInDocument(router, "/en/dashboard")).toBe(false)
    expect(staysInDocument(router, "https://example.com/en/docs")).toBe(false)
  })
})

describe("navigate", () => {
  it("loads the page first, then changes the address", async () => {
    const router = fakeRouter("/en/docs")
    await go(router, "/en/docs/quick-check#costs")
    expect(router.preloadRoute).toHaveBeenCalledWith({ to: "/en/docs/quick-check" })
    expect(router.navigate).toHaveBeenCalledWith({ href: "/en/docs/quick-check#costs", state: {} })
    expect(router.preloadRoute.mock.invocationCallOrder[0]).toBeLessThan(router.navigate.mock.invocationCallOrder[0])
    expect(assign).not.toHaveBeenCalled()
  })

  it("can keep the scroll position", async () => {
    const router = fakeRouter("/en")
    await go(router, "/de", { scroll: false })
    expect(router.navigate).toHaveBeenCalledWith({ href: "/de", state: { keepScroll: true } })
  })

  it("opens another group as a new document", async () => {
    const router = fakeRouter("/en")
    await go(router, "/en/dashboard")
    expect(assign).toHaveBeenCalledWith("/en/dashboard")
    expect(router.navigate).not.toHaveBeenCalled()
  })

  it.each([undefined, [{ status: "success" }, { status: "error" }]])("opens a page that can't load as a new document", async (matches) => {
    const router = fakeRouter("/en/docs", matches ?? null)
    await go(router, "/en/docs/quick-check")
    expect(assign).toHaveBeenCalledWith("/en/docs/quick-check")
    expect(router.navigate).not.toHaveBeenCalled()
  })

  it("follows the last click when an earlier page is still loading", async () => {
    const router = fakeRouter("/en/docs")
    await Promise.all([go(router, "/en/docs/quick-check"), go(router, "/en/docs/assistant")])
    expect(router.navigate).toHaveBeenCalledTimes(1)
    expect(router.navigate).toHaveBeenCalledWith({ href: "/en/docs/assistant", state: {} })
  })
})
