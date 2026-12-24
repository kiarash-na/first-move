import { beforeEach, describe, expect, it, vi } from "vitest"
import { LEAVING_MS, RELOAD_GUARD_SCRIPT, RELOAD_KEY, RELOAD_PAUSE_MS, START_MS } from "./reload-guard"

const ORIGIN = "https://www.example.com"
const ENTRY = `${ORIGIN}/assets/index-a1.js`
const STYLE = `${ORIGIN}/assets/index-a1.css`

/** A page with the guard in its head; `age` is how long it has been open. */
function openPage({ storage = sessionStorage as Pick<Storage, "getItem" | "setItem" | "removeItem">, answer = async () => new Response(null), age = 0 } = {}) {
  const listeners: Record<string, (event: unknown) => void> = {}
  const reload = vi.fn()
  let now = age
  const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(answer)
  const names = ["location", "sessionStorage", "fetch", "addEventListener", "performance", "window"]
  const listen = (type: string, listener: (event: unknown) => void) => void (listeners[type] = listener)
  new Function(...names, RELOAD_GUARD_SCRIPT)({ origin: ORIGIN, href: `${ORIGIN}/en`, reload }, storage, fetch, listen, { now: () => now }, window)
  return {
    reload,
    fetch,
    leave: () => listeners.beforeunload({}),
    wait: (ms: number) => void (now += ms),
    fail: (tagName: string, file: object) => listeners.error({ target: { tagName, ...file } }),
    /** A part of the page that loads later; returns the message the router will see. */
    failPart: (message = "Failed to fetch dynamically imported module: x") => {
      const payload = new Error(message)
      listeners["vite:preloadError"]({ payload })
      return payload.message
    },
  }
}
const settled = () => new Promise((resolve) => setTimeout(resolve))

beforeEach(() => {
  sessionStorage.clear()
  document.head.innerHTML = ""
  window.pagesAhead = 0
  delete window.pageKept
  vi.useRealTimers()
})

describe("RELOAD_GUARD_SCRIPT", () => {
  it.each([
    ["script", "SCRIPT", { src: ENTRY }],
    ["style", "LINK", { rel: "stylesheet", href: STYLE }],
  ])("reloads once when a %s of the page is gone", async (_, tagName, file) => {
    const page = openPage()
    page.fail(tagName, file)
    page.fail(tagName, file)
    await settled()
    expect(page.reload).toHaveBeenCalledTimes(1)
    expect(page.fetch).toHaveBeenCalledExactlyOnceWith(`${ORIGIN}/en`, { method: "HEAD", cache: "no-store" })

    const again = openPage()
    again.fail(tagName, file)
    await settled()
    expect(again.reload).not.toHaveBeenCalled()
  })

  it("reloads again after a later update", async () => {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now() - RELOAD_PAUSE_MS - 1))
    const page = openPage()
    page.failPart()
    await settled()
    expect(page.reload).toHaveBeenCalledTimes(1)
  })

  it.each([
    ["no sheet", null, 1],
    ["an empty sheet, as after a 404", { cssRules: [] }, 1],
    ["a sheet nobody may read, as after a lost connection", { get cssRules(): never { throw new Error("SecurityError") } }, 1],
    ["its rules", { cssRules: [{}] }, 0],
  ])("sees whether a style above the script has failed: %s", async (_, sheet, reloads) => {
    document.head.innerHTML = `<link rel="stylesheet" href="${STYLE}"><link rel="stylesheet" href="https://other.example.com/x.css">`
    Object.defineProperty(document.querySelector("link"), "sheet", { value: sheet })
    const page = openPage()
    await settled()
    expect(page.reload).toHaveBeenCalledTimes(reloads)
  })

  it.each([
    ["a picture", "IMG", { src: `${ORIGIN}/assets/photo.jpg` }],
    ["a file that was only announced", "LINK", { rel: "modulepreload", href: ENTRY }],
    ["another site's script", "SCRIPT", { src: "https://other.example.com/assets/x.js" }],
  ])("leaves %s alone", async (_, tagName, file) => {
    const page = openPage()
    page.fail(tagName, file)
    await settled()
    expect(page.fetch).not.toHaveBeenCalled()
  })

  it.each([
    ["no connection", () => Promise.reject(new TypeError("offline"))],
    ["a broken site", async () => new Response(null, { status: 503 })],
  ])("keeps the open page with %s, and may try later", async (_, answer) => {
    const page = openPage({ answer })
    page.failPart()
    await settled()
    expect(page.reload).not.toHaveBeenCalled()
    expect(sessionStorage.getItem(RELOAD_KEY)).toBeNull()
  })

  it("does nothing where it could not remember the reload", async () => {
    const blocked = () => {
      throw new Error("blocked")
    }
    const page = openPage({ storage: { getItem: blocked, setItem: blocked, removeItem: blocked } })
    page.failPart()
    await settled()
    expect(page.reload).not.toHaveBeenCalled()
  })

  it("leaves an open page alone that only loads another one ahead, but not one that is starting", async () => {
    window.pagesAhead = 1
    const open = openPage({ age: START_MS + 1 })
    open.failPart()
    await settled()
    expect(open.reload).not.toHaveBeenCalled()
    const starting = openPage({ age: 500 })
    starting.failPart()
    await settled()
    expect(starting.reload).toHaveBeenCalledTimes(1)
  })

  it("never holds back somebody who leaves the page: Firefox drops what still loads", async () => {
    const page = openPage()
    page.leave()
    page.fail("SCRIPT", { src: ENTRY })
    page.failPart()
    await settled()
    expect(page.fetch).not.toHaveBeenCalled()

    // Still here, so it was a download: the next missing file counts again.
    page.wait(LEAVING_MS)
    page.failPart()
    await settled()
    expect(page.reload).toHaveBeenCalledTimes(1)
  })

  it("lets a click win that comes while it asks whether the site answers", async () => {
    const page = openPage()
    page.failPart()
    page.leave()
    await settled()
    expect(page.fetch).toHaveBeenCalledTimes(1)
    expect(page.reload).not.toHaveBeenCalled()
    expect(sessionStorage.getItem(RELOAD_KEY)).toBeNull()
  })

  it("never reloads a page that holds what only its memory has", async () => {
    window.pageKept = true
    const page = openPage()
    expect(page.failPart()).toMatch(/^Missing file: /)
    await settled()
    expect(page.fetch).not.toHaveBeenCalled()
  })

  it("keeps the router from a second reload of its own", async () => {
    sessionStorage.setItem("tanstack_router_reload:Failed to fetch dynamically imported module: old", "1")
    const page = openPage()
    expect(Object.keys(sessionStorage)).toEqual([])
    expect(page.failPart()).toMatch(/^Failed to fetch/)
    expect(openPage().failPart()).toMatch(/^Missing file: Failed to fetch/)
  })
})
