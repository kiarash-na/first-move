import { describe, expect, it } from "vitest"
import { pathOf } from "./path-of"

describe("pathOf", () => {
  it("drops the query and the hash", () => {
    expect(pathOf("/en/docs?a=1#b")).toBe("/en/docs")
    expect(pathOf("/en#b?c")).toBe("/en")
  })
})
