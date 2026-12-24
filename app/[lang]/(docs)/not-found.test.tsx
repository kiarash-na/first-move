import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import en from "@/dictionaries/en/common.json"
import DocsNotFound from "./not-found"

describe("docs not-found", () => {
  it("links back to the docs in the page language", () => {
    render(<DocsNotFound lang="en" copy={en.notFound} />)
    expect(screen.getByRole("heading", { name: en.notFound.title })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: en.notFound.home })).toHaveAttribute("href", "/en/docs")
  })
})
