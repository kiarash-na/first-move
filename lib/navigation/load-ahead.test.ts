import type { AnyRouter } from "@tanstack/react-router"
import { describe, expect, it, vi } from "vitest"
import { ahead, loadAhead } from "./load-ahead"

const routerWith = (preloadRoute: () => Promise<unknown>) => ({ preloadRoute: vi.fn(preloadRoute) }) as unknown as AnyRouter

describe("ahead", () => {
  it("counts what is loading and hands on the result, or the error", async () => {
    const first = ahead(async () => "a")
    const second = ahead(() => Promise.reject(new Error("gone")))
    expect(window.pagesAhead).toBe(2)
    expect(await first).toBe("a")
    await expect(second).rejects.toThrow("gone")
    expect(window.pagesAhead).toBe(0)
  })
})

describe("loadAhead", () => {
  it("loads the page of an address and says that it runs", async () => {
    const seen: unknown[] = []
    const router = routerWith(async () => {
      seen.push(window.pagesAhead)
      return [{ status: "success" }]
    })
    expect(await loadAhead(router, "/en/docs?a=1#b")).toBe(true)
    expect(router.preloadRoute).toHaveBeenCalledWith({ to: "/en/docs" })
    expect([...seen, window.pagesAhead]).toEqual([1, 0])
  })

  it.each([undefined, [{ status: "success" }, { status: "error" }]])("says when the page can't load", async (matches) => {
    expect(await loadAhead(routerWith(async () => matches), "/en/docs")).toBe(false)
  })

  it("is over even when the router throws", async () => {
    await expect(loadAhead(routerWith(() => Promise.reject(new Error("no"))), "/en/docs")).rejects.toThrow("no")
    expect(window.pagesAhead).toBe(0)
  })
})
