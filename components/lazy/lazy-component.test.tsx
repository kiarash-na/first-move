import { act, render, screen } from "@testing-library/react"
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
})
