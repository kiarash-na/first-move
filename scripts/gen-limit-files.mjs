#!/usr/bin/env node
/**
 * `node scripts/gen-limit-files.mjs <folder>` writes invented attachments of several sizes up to
 * the caps of `lib/ai/documents/limits.ts`: the largest ones unpack to just under 50 MB. Send them
 * to the closed beta's `/outbox` to see what a Worker's 128 MB of memory can take.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { runnerImport } from "vite"

const folder = process.argv[2]
if (!folder) throw new Error("Usage: node scripts/gen-limit-files.mjs <folder>")
const load = async (file) => (await runnerImport(file, { resolve: { tsconfigPaths: true } })).module
const { makeDocx, makeXlsx } = await load("./lib/ai/documents/test-utils/office.ts")
const { makePdf } = await load("./lib/ai/documents/test-utils/pdf.ts")

/** Unpacked megabytes of the office files; the last one is just under the cap. */
const SIZES = [1, 5, 10, 20, 49]
const SENTENCE = "Our invented village has 42 buildings on 3.5 hectares and a cool river nearby. "

mkdirSync(folder, { recursive: true })
const write = (name, bytes) => {
  writeFileSync(path.join(folder, name), bytes)
  console.log(`${name}: ${(bytes.byteLength / 1e6).toFixed(2)} MB`)
}

for (const size of SIZES) {
  // One table row of 20 numbers is about 660 characters of XML, one paragraph about 850.
  const rows = Array.from({ length: Math.round((size * 1e6) / 660) }, (_, row) => Array.from({ length: 20 }, (_, column) => ((row * 37 + column * 101) % 9973) / 10))
  write(`table-${size}mb.xlsx`, await makeXlsx([{ name: "Buildings", rows }]))
  write(`text-${size}mb.docx`, await makeDocx(Array.from({ length: Math.round((size * 1e6) / 850) }, (_, index) => `${index}: ${SENTENCE.repeat(10)}`)))
}
write("plan-60-pages.pdf", makePdf(Array.from({ length: 60 }, (_, page) => `Page ${page + 1}. ${SENTENCE.repeat(20)}`)))
