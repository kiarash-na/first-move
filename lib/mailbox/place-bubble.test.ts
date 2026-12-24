// @vitest-environment node
import { describe, expect, it } from "vitest"
import { placeBubble } from "./place-bubble"

const view = { width: 390, height: 800 }
const bubble = { width: 280, height: 90 }
const tag = (left: number, top: number) => ({ left, top, width: 160, height: 24 })

describe("placeBubble", () => {
  it("stands below the tag, in line with it", () => {
    expect(placeBubble(tag(20, 100), bubble, view)).toEqual({ left: 20, top: 132 })
  })

  it("moves inwards at the right edge, and never past the left one", () => {
    expect(placeBubble(tag(200, 100), bubble, view).left).toBe(98)
    expect(placeBubble(tag(-5, 100), bubble, view).left).toBe(12)
    expect(placeBubble(tag(200, 100), { width: 400, height: 90 }, view).left).toBe(12)
  })

  it("stands above when there is no room below, unless there is none above either", () => {
    expect(placeBubble(tag(20, 740), bubble, view).top).toBe(642)
    expect(placeBubble(tag(20, 60), { width: 280, height: 750 }, view).top).toBe(92)
  })
})
