import { render } from "@testing-library/react"
import { createRef } from "react"
import { describe, expect, it, vi } from "vitest"
import { useMergedRef } from "./use-merged-ref"

describe("useMergedRef", () => {
  it("fills an object ref and calls a function ref, and clears both", () => {
    const own = createRef<HTMLAnchorElement>()
    const given = vi.fn()
    function Probe() {
      return <a ref={useMergedRef(own, given)} />
    }
    const { container, unmount } = render(<Probe />)
    expect(own.current).toBe(container.firstChild)
    expect(given).toHaveBeenLastCalledWith(container.firstChild)
    unmount()
    expect(own.current).toBeNull()
    expect(given).toHaveBeenLastCalledWith(null)
  })
})
