#!/usr/bin/env node
/**
 * `node scripts/apply-text-draft.mjs docs/90_work/drafts/<draft>.json` puts drafted texts live in
 * the working tree: every `find` of the draft becomes its `replace`, `TODAY` the current date. It
 * changes nothing unless each `find` stands exactly once in its file and no gap for the owner
 * (`OWNER:`) is left. Run `pnpm gen:knowledge` afterwards: the mailbox answers from the docs.
 */
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

/** The files as they read with the draft: `{ file: content }`. */
export function applyDraft(draft, today, read = (file) => readFileSync(path.join(ROOT, file), "utf8")) {
  return Object.fromEntries(
    Object.entries(draft).map(([file, changes]) => {
      const content = changes.reduce((text, { find, replace }) => {
        if (text.split(find).length !== 2) throw new Error(`${file}: not there exactly once: ${find}`)
        return text.replace(find, () => replace.replaceAll("TODAY", today))
      }, read(file))
      return [file, content]
    }),
  )
}

/** The parts only the owner can fill in. */
export const gaps = (draft) => Object.values(draft).flatMap((changes) => changes.flatMap(({ replace }) => replace.match(/OWNER: [^|]+/g) ?? []))

function main() {
  const draft = JSON.parse(readFileSync(path.resolve(process.argv[2]), "utf8"))
  const open = gaps(draft)
  if (open.length > 0) throw new Error(`Fill in first:\n${open.join("\n")}`)
  const files = applyDraft(draft, new Date().toISOString().slice(0, 10))
  for (const [file, content] of Object.entries(files)) writeFileSync(path.join(ROOT, file), content)
  console.log(`Changed: ${Object.keys(files).join(", ")}\nNext: pnpm gen:knowledge`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
