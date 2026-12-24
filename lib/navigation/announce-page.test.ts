import type { AnyRouter } from "@tanstack/react-router"
import { beforeEach, describe, expect, it } from "vitest"
import { announcePages } from "./announce-page"

function setUp() {
  let rendered: (event: { fromLocation?: object; pathChanged: boolean }) => void = () => {}
  announcePages({ subscribe: (_name: string, fn: typeof rendered) => (rendered = fn) } as unknown as AnyRouter)
  return (event: { fromLocation?: object; pathChanged: boolean }) => rendered(event)
}
const region = () => document.querySelector("[data-slot=page-announcer]")

beforeEach(() => {
  document.body.innerHTML = ""
})

describe("announcePages", () => {
  it("says the title after a page swap, in one region", () => {
    const rendered = setUp()
    document.title = "Quick Check · First Move"
    rendered({ fromLocation: {}, pathChanged: true })
    expect(region()).toHaveTextContent("Quick Check · First Move")
    expect(region()).toHaveAttribute("aria-live", "assertive")
    document.title = "Introduction · First Move"
    rendered({ fromLocation: {}, pathChanged: true })
    expect(document.querySelectorAll("[data-slot=page-announcer]")).toHaveLength(1)
    expect(region()).toHaveTextContent("Introduction · First Move")
  })

  it("stays silent on the first load and on moves inside a page", () => {
    const rendered = setUp()
    rendered({ pathChanged: true })
    rendered({ fromLocation: {}, pathChanged: false })
    expect(region()).toBeNull()
  })
})
