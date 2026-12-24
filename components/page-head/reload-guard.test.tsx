import { render } from "@testing-library/react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RELOAD_GUARD_SCRIPT } from "@/lib/navigation/reload-guard"
import { ReloadGuard } from "./reload-guard"

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("ReloadGuard", () => {
  it("is JavaScript in the finished page, and cannot end its script element early", () => {
    vi.stubGlobal("window", undefined)
    expect(renderToStaticMarkup(<ReloadGuard />)).toBe(`<script type="text/javascript">${RELOAD_GUARD_SCRIPT}</script>`)
    expect(RELOAD_GUARD_SCRIPT).not.toMatch(/<\/|<!--/)
  })

  it("is inert text when React renders it in the browser", () => {
    const { container } = render(<ReloadGuard />)
    expect(container.querySelector("script")).toHaveAttribute("type", "text/plain")
  })
})
