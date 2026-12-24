// @vitest-environment node
import { describe, expect, it } from "vitest"
import { splitValue } from "./split-value"

describe("splitValue", () => {
  it("keeps a value that fits as it is, an empty one too", () => {
    expect(splitValue("abc", 3)).toEqual(["abc"])
    expect(splitValue("", 3)).toEqual([""])
  })

  it("cuts a longer one into parts that add up to it", () => {
    expect(splitValue("abcdefg", 3)).toEqual(["abc", "def", "g"])
  })

  it("never cuts through a character", () => {
    const parts = splitValue("ab😀cd😀", 3)
    expect(parts).toEqual(["ab", "😀c", "d😀"])
  })
})
