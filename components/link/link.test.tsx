import { createEvent, fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import Link from "./link"

const router = vi.hoisted(() => ({ state: { location: { pathname: "/en/docs" } }, preloadRoute: vi.fn(async () => []), navigate: vi.fn(async () => {}) }))
const context = vi.hoisted(() => ({ router: undefined as unknown }))
vi.mock("@tanstack/react-router", async (original) => ({ ...(await original<typeof import("@tanstack/react-router")>()), useRouter: () => context.router }))

/** Clicks the only link; true when the browser would follow it itself. */
function click(init: MouseEventInit = {}): boolean {
  const link = screen.getByRole("link")
  const event = createEvent.click(link, { button: 0, ...init })
  // jsdom cannot open pages, so stop it after the component has decided.
  let followed = false
  window.addEventListener("click", (last) => { followed = !last.defaultPrevented; last.preventDefault() }, { once: true })
  fireEvent(link, event)
  return followed
}

beforeEach(() => {
  context.router = router
  vi.clearAllMocks()
})

describe("Link", () => {
  it("swaps the page inside its group", async () => {
    render(<Link href="/en/docs/quick-check">Quick Check</Link>)
    expect(click()).toBe(false)
    await vi.waitFor(() => expect(router.navigate).toHaveBeenCalledWith({ href: "/en/docs/quick-check", state: {} }))
  })

  it("keeps the scroll position when asked to", async () => {
    render(<Link href="/de/docs" scroll={false}>DE</Link>)
    click()
    await vi.waitFor(() => expect(router.navigate).toHaveBeenCalledWith({ href: "/de/docs", state: { keepScroll: true } }))
  })

  it("is a plain link to another group, another site, and without a router", () => {
    const { rerender } = render(<Link href="/en/dashboard">Dashboard</Link>)
    expect(click()).toBe(true)
    rerender(<Link href="https://example.com">Example</Link>)
    expect(click()).toBe(true)
    context.router = undefined
    rerender(<Link href="/en/docs">Docs</Link>)
    expect(click()).toBe(true)
    expect(router.navigate).not.toHaveBeenCalled()
  })

  it.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])("leaves %o to the browser", (init) => {
    render(<Link href="/en/docs/quick-check">Quick Check</Link>)
    expect(click(init)).toBe(true)
    expect(router.preloadRoute).not.toHaveBeenCalled()
  })

  it("respects a click handler that stops the click, and hands on the ref", () => {
    const ref = { current: null as HTMLAnchorElement | null }
    render(<Link ref={ref} href="/en/docs/quick-check" onClick={(event) => event.preventDefault()}>Quick Check</Link>)
    click()
    expect(router.preloadRoute).not.toHaveBeenCalled()
    expect(ref.current).toBe(screen.getByRole("link"))
  })
})
