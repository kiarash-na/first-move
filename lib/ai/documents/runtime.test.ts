// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { makeDocx, makeXlsx } from "./test-utils/office"
import { makePdf } from "./test-utils/pdf"
import { readerInRuntime } from "./test-utils/runtime"

const SENTENCE = "Our invented village has 42 buildings on 3.5 hectares and a cool river nearby. "

/** Files this large made a library start a `Worker`, which Cloudflare does not have. */
describe("documents above 512 KB unpacked, inside Cloudflare's runtime", () => {
  let reader: Awaited<ReturnType<typeof readerInRuntime>>
  beforeAll(async () => {
    reader = await readerInRuntime()
  }, 60_000)
  afterAll(() => reader?.stop())

  it("reads an Excel table of 40,000 cells", async () => {
    const rows = Array.from({ length: 2_000 }, (_, row) => Array.from({ length: 20 }, (_, column) => row * 20 + column))
    const result = await reader.read(await makeXlsx([{ name: "Buildings", rows }]))
    expect(result).toMatchObject({ ok: true, type: "text", document: { kind: "xlsx", sheets: ["Buildings"] } })
    expect(result.ok && result.type === "text" && result.document.text).toContain("\n20\t21\t22\t")
  })

  it("reads a Word document and a PDF", async () => {
    const docx = await reader.read(await makeDocx(Array.from({ length: 1_200 }, (_, index) => `${index}: ${SENTENCE.repeat(8)}`)))
    expect(docx).toMatchObject({ ok: true, document: { kind: "docx", truncated: true } })
    const pdf = await reader.read(makePdf(Array.from({ length: 40 }, (_, page) => `Page ${page + 1}. ${SENTENCE.repeat(20)}`)))
    expect(pdf).toMatchObject({ ok: true, document: { kind: "pdf", pages: 40 } })
  })
})
