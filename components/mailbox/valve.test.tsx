import { render } from "@testing-library/react"
import { expect, it } from "vitest"
import { Valve } from "./valve"

it("draws a decoration that says nothing to a screen reader", () => {
  const { container } = render(<Valve />)
  expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  expect(container.querySelector(".valve__lever")).toHaveAttribute("d", "M24 2V20")
})
