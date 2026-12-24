import { act, render, screen } from "@testing-library/react"
import { Activity } from "react"
import { describe, expect, it, vi } from "vitest"
import { lazyComponent } from "./lazy-component"

describe("lazyComponent", () => {
  it("loads the component when it first shows, with a stand-in until then", async () => {
    const load = vi.fn(async () => ({ default: ({ name }: { name: string }) => <p>Chart of {name}</p> }))
    const Chart = lazyComponent(load, () => <p>Loading</p>)
    expect(load).not.toHaveBeenCalled()
    render(<Chart name="costs" />)
    expect(screen.getByText("Loading")).toBeInTheDocument()
    expect(await screen.findByText("Chart of costs")).toBeInTheDocument()
    expect(screen.queryByText("Loading")).not.toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("keeps the placeholder, and the page around it, when its file is gone", async () => {
    const Part = lazyComponent<{ name: string }>(
      () => Promise.reject(new TypeError("Failed to fetch dynamically imported module")),
      () => <p>placeholder</p>,
    )
    render(
      <main>
        <h1>Page</h1>
        <Part name="x" />
      </main>,
    )
    await act(async () => {})
    expect(screen.getByRole("heading", { name: "Page" })).toBeInTheDocument()
    expect(screen.getByText("placeholder")).toBeInTheDocument()
  })

  it("asks once more at once, because the first request may have failed before anybody needed the part", async () => {
    const load = vi.fn(async () => ({ default: () => <p>Explanation</p> })).mockRejectedValueOnce(new TypeError("Failed to fetch"))
    const Part = lazyComponent(load, () => <p>placeholder</p>)
    render(<Part />)
    expect(await screen.findByText("Explanation")).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("loads what failed without a connection when the browser is online again", async () => {
    let online = false
    const load = vi.fn(async () => {
      if (!online) throw new TypeError("Failed to fetch")
      return { default: () => <p>Chart</p> }
    })
    const Part = lazyComponent(load, () => <p>placeholder</p>)
    render(<Part />)
    await act(async () => {})
    expect(screen.getByText("placeholder")).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(2)

    online = true
    act(() => void window.dispatchEvent(new Event("online")))
    expect(await screen.findByText("Chart")).toBeInTheDocument()
    act(() => void window.dispatchEvent(new Event("online")))
    expect(load).toHaveBeenCalledTimes(3)
  })

  it("loads it the next time the part shows, also on a page that was only hidden", async () => {
    let online = false
    const Part = lazyComponent(
      async () => {
        if (!online) throw new TypeError("Failed to fetch")
        return { default: () => <p>Chart</p> }
      },
      () => <p>placeholder</p>,
    )
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Part />
      </Activity>
    )
    const { rerender } = render(page("visible"))
    await act(async () => {})
    rerender(page("hidden"))
    online = true
    rerender(page("visible"))
    expect(await screen.findByText("Chart")).toBeInTheDocument()
  })
})
