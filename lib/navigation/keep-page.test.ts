import { afterEach, describe, expect, it, vi } from "vitest"
import { keepPage } from "./keep-page"

afterEach(() => {
  vi.unstubAllGlobals()
  delete window.pageKept
})

describe("keepPage", () => {
  it("tells the reload guard to leave the page alone", () => {
    keepPage()
    expect(window.pageKept).toBe(true)
  })

  it("does nothing on the server", () => {
    vi.stubGlobal("window", undefined)
    expect(keepPage).not.toThrow()
  })
})
