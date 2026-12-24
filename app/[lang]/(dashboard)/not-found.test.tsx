import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import de from "@/dictionaries/de/common.json"
import DashboardNotFound from "./not-found"

describe("dashboard not-found", () => {
  it("links back to the dashboard in the page language", () => {
    render(<DashboardNotFound lang="de" copy={de.notFound} />)
    expect(screen.getByRole("heading", { name: de.notFound.title })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: de.notFound.home })).toHaveAttribute("href", "/de/dashboard")
  })
})
