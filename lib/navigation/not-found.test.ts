import { describe, expect, it } from "vitest"
import { notFound } from "./not-found"

describe("notFound", () => {
  it("throws what the router answers with a 404", () => {
    expect(() => notFound()).toThrow(expect.objectContaining({ isNotFound: true }))
  })
})
