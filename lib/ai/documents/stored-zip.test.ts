// @vitest-environment node
import { describe, expect, it } from "vitest"
import { DOCUMENT_LIMITS } from "./limits"
import { storedZip } from "./stored-zip"
import { makeZip } from "./test-utils/zip"
import { readZipDirectory, verifyZip } from "./zip-guard"

describe("storedZip", () => {
  it("holds the same entries as the ZIP it is filled from, uncompressed", async () => {
    const original = await makeZip([
      { name: "xl/workbook.xml", data: "<w/>".repeat(50) },
      { name: "xl/ä.xml", data: "" },
      { name: "xl/sheet.xml", data: "<s>1</s>" },
    ])
    const directory = readZipDirectory(original, DOCUMENT_LIMITS)
    if (!directory.ok) throw new Error("fixture")
    const { zip, slots } = storedZip(directory.entries)
    expect(await verifyZip(original, directory.entries, slots)).toBeNull()

    const copy = readZipDirectory(zip, DOCUMENT_LIMITS)
    if (!copy.ok) throw new Error(copy.problem)
    expect(copy.entries.map(({ name, method, uncompressedSize }) => [name, method, uncompressedSize])).toEqual([["xl/workbook.xml", 0, 200], ["xl/ä.xml", 0, 0], ["xl/sheet.xml", 0, 8]])
    const read = new Map(copy.entries.map((entry) => [entry, new Uint8Array(entry.uncompressedSize)]))
    expect(await verifyZip(zip, copy.entries, read)).toBeNull()
    expect([...read.values()].map((data) => new TextDecoder().decode(data))).toEqual(["<w/>".repeat(50), "", "<s>1</s>"])
  })

  it("is an empty ZIP without entries", () => {
    expect(readZipDirectory(storedZip([]).zip, DOCUMENT_LIMITS)).toEqual({ ok: true, entries: [] })
  })
})
