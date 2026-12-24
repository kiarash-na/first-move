import { readDocx } from "./docx"
import type { DocumentLimits } from "./limits"
import { slimDocxXml } from "./slim-docx"
import { storedZip } from "./stored-zip"
import type { Extracted } from "./types"
import { isWorksheet, readXlsx, sheetExtent } from "./xlsx"
import { isXmlPart, verifyZip, type ZipEntry } from "./zip-guard"

const ENTRY_ERRORS = { "too-large": "zip-bomb", corrupt: "corrupt" } as const
const TAG = "<".charCodeAt(0)
const WORD_PART = /^word\/[^/]+\.xml$/
/** Parts of a Word file without its text, which the parser never opens: a chart with hourly values has 100,000 tags. */
const WORD_EXTRA = /^(?:word\/(?:charts|diagrams|glossary|theme)|customXml|docProps)\//

/** An Excel workbook, unpacked and checked once; the parser gets the unpacked parts. */
export async function readWorkbook(bytes: Uint8Array, entries: readonly ZipEntry[], limits: DocumentLimits): Promise<Extracted> {
  const { zip, slots } = storedZip(entries.filter((entry) => isXmlPart(entry.name)))
  const problem = await verifyZip(bytes, entries, slots)
  if (problem) return { ok: false, error: ENTRY_ERRORS[problem] }
  let cells = 0
  for (const [{ name }, xml] of slots) {
    if (!isWorksheet(name)) continue
    const { rows, columns } = sheetExtent(new TextDecoder().decode(xml))
    // A row by itself needs as much memory as two cells.
    cells += rows * Math.max(columns, 2)
    if (cells > limits.sheetCells) return { ok: false, error: "sheet-too-large" }
  }
  const xlsx = await readXlsx(zip)
  return xlsx.ok ? { ok: true, text: xlsx.text, sheets: xlsx.sheets, warnings: [] } : xlsx
}

/** A Word document: checked, without its charts and other extras, and its text parts freed from formatting and counted before the parser sees them. */
export async function readWordFile(bytes: Uint8Array, entries: readonly ZipEntry[], limits: DocumentLimits): Promise<Extracted> {
  const unpacked = new Map(entries.filter(({ name }) => isXmlPart(name) && !WORD_EXTRA.test(name)).map((entry) => [entry, new Uint8Array(entry.uncompressedSize)]))
  const problem = await verifyZip(bytes, entries, unpacked)
  if (problem) return { ok: false, error: ENTRY_ERRORS[problem] }

  const slim = new Map<ZipEntry, Uint8Array>()
  let tags = 0
  for (const [entry, xml] of unpacked) {
    const data = WORD_PART.test(entry.name) ? new TextEncoder().encode(slimDocxXml(new TextDecoder().decode(xml))) : xml
    for (const byte of data) if (byte === TAG) tags++
    if (tags > limits.wordTags) return { ok: false, error: "zip-bomb" }
    slim.set({ ...entry, uncompressedSize: data.byteLength }, data)
    unpacked.delete(entry)
  }
  const { zip, slots } = storedZip([...slim.keys()])
  for (const [entry, data] of slim) slots.get(entry)?.set(data)
  slim.clear()

  const docx = await readDocx(zip)
  return docx.ok ? { ok: true, text: docx.text, warnings: [] } : docx
}
