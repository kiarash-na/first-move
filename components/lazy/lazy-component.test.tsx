import { render, screen } from "@testing-library/react"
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
})
