import type { AnyRouter } from "@tanstack/react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { managePageScroll } from "./page-scroll"

interface Entry {
  href: string
  hash: string
  state: { __TSR_key?: string; keepScroll?: boolean }
}

const scrollTo = vi.fn()

/** A router that only tells its listeners what happens, as TanStack's does. */
function setUp() {
  const listeners: Record<string, (event: unknown) => void> = {}
  let onHistory: (event: { action: { type: string } }) => void = () => {}
  const builtIn = vi.fn()
  const router = {
    subscribers: new Set([{ eventType: "onRendered", fn: builtIn }]),
    history: { subscribe: (fn: typeof onHistory) => (onHistory = fn) },
    subscribe: (name: string, fn: (event: unknown) => void) => (listeners[name] = fn),
  }
  managePageScroll(router as unknown as AnyRouter)
  return {
    router,
    move(type: "PUSH" | "BACK", from: Entry | undefined, to: Entry, changed: { path?: boolean; hash?: boolean } = { path: true }) {
      onHistory({ action: { type } })
      const event = { fromLocation: from, toLocation: to, pathChanged: changed.path ?? false, hashChanged: changed.hash ?? false }
      listeners.onBeforeLoad(event)
      listeners.onRendered(event)
    },
  }
}

const entry = (href: string, key?: string, state = {}): Entry => ({ href, hash: href.split("#")[1] ?? "", state: { __TSR_key: key, ...state } })
const top = (value: number) => ({ top: value, left: 0, behavior: "instant" })

beforeEach(() => {
  scrollTo.mockReset()
  window.scrollTo = scrollTo
  Object.defineProperty(window, "scrollY", { configurable: true, value: 0, writable: true })
  document.body.innerHTML = ""
})

describe("managePageScroll", () => {
  it("replaces the router's own scroll handling", () => {
    expect(setUp().router.subscribers.size).toBe(0)
  })

  it("leaves the first load to the browser", () => {
    setUp().move("PUSH", undefined, entry("/en", "a"))
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it("starts a new page at the top, and returns to where the visitor left on the way back", () => {
    const { move } = setUp()
    const [docs, page] = [entry("/en/docs", "a"), entry("/en/docs/quick-check", "b")]
    window.scrollY = 640
    move("PUSH", docs, page)
    expect(scrollTo).toHaveBeenLastCalledWith(top(0))
    window.scrollY = 90
    move("BACK", page, docs)
    expect(scrollTo).toHaveBeenLastCalledWith(top(640))
  })

  it("keeps the position when the link asks for it", () => {
    setUp().move("PUSH", entry("/en", "a"), entry("/de", "b", { keepScroll: true }))
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it("jumps to the hash of a new page, and glides to one on the same page", () => {
    const target = document.body.appendChild(document.createElement("h2"))
    target.id = "costs"
    target.scrollIntoView = vi.fn()
    const { move } = setUp()
    move("PUSH", entry("/en/docs", "a"), entry("/en/docs/quick-check#costs", "b"))
    expect(target.scrollIntoView).toHaveBeenLastCalledWith({ behavior: "instant" })
    move("PUSH", entry("/en/docs/quick-check", "b"), entry("/en/docs/quick-check#costs", "c"), { hash: true })
    expect(target.scrollIntoView).toHaveBeenLastCalledWith(undefined)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it("does nothing for the moves the browser makes on its own", () => {
    const { move } = setUp()
    move("PUSH", entry("/en", "a"), entry("/en#overview"), { hash: true })
    move("BACK", entry("/en#overview"), entry("/en", "a"), { hash: true })
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
