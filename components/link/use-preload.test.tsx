import type { AnyRouter } from "@tanstack/react-router"
import { cleanup, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { usePreload } from "./use-preload"

const router = { state: { location: { pathname: "/en/docs" } }, preloadRoute: vi.fn() }
let show: () => void = () => {}
const observe = vi.fn()
const disconnect = vi.fn()

class FakeObserver {
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    show = () => callback([{ isIntersecting: true }])
  }
  observe = observe
  disconnect = disconnect
}

function Probe({ href }: { href: string | null }) {
  return <a ref={usePreload(router as unknown as AnyRouter, href)} href={href ?? "#"} />
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeObserver)
  vi.stubGlobal("requestIdleCallback", (task: () => void) => (task(), 1))
  vi.stubGlobal("cancelIdleCallback", vi.fn())
  vi.clearAllMocks()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("usePreload", () => {
  it("loads the page once its link is on screen, not before", () => {
    render(<Probe href="/en/docs/quick-check#costs" />)
    expect(router.preloadRoute).not.toHaveBeenCalled()
    show()
    expect(router.preloadRoute).toHaveBeenCalledWith({ to: "/en/docs/quick-check" })
    expect(disconnect).toHaveBeenCalled()
  })

  it("ignores links to other groups, and links that should not load ahead", () => {
    render(<Probe href="/en/dashboard" />)
    render(<Probe href={null} />)
    expect(observe).not.toHaveBeenCalled()
  })

  it("stops watching when the link goes away", () => {
    render(<Probe href="/en/docs/quick-check" />).unmount()
    expect(disconnect).toHaveBeenCalled()
  })
})
