#!/usr/bin/env node
/**
 * `node scripts/apply-text-draft.mjs docs/90_work/drafts/<draft>.json` puts drafted texts live in
 * the working tree: every `find` of the draft becomes its `replace`, `TODAY` the current date. It
 * changes nothing unless each `find` stands exactly once in its file and no gap for the owner
 * (`OWNER:`) is left. Run `pnpm gen:knowledge` afterwards: the mailbox answers from the docs.
 *
 * With `--review` it changes no text and writes `<draft>.md` for the owner: every changed
 * sentence, today's next to the new one.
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

/** A line's sentences as a person reads them: without JSON's quotes, and safe inside a table cell. */
function sentences(line) {
  let text = line.trim().replace(/,$/, "")
  try {
    text = JSON.parse(text)
  } catch {
    // Not a string of a dictionary: shown as it stands.
  }
  return text.replace(/^\|\s*|\s*\|$/g, "").replaceAll("|", "·").split(/(?<=[.:?!)])(?<!\b(?:Art|Abs|lit|Inc|U\.S)\.) (?=[\p{Lu}*[{])/u)
}

/** The sentences that differ, from the first one to the last. */
function changed(before, after) {
  const [a, b] = [sentences(before), sentences(after)]
  while (a.length && b.length && a[0] === b[0]) [a, b].forEach((list) => list.shift())
  while (a.length && b.length && a.at(-1) === b.at(-1)) [a, b].forEach((list) => list.pop())
  return [a, b].map((list) => list.join(" ") || "(nothing)").join(" | ")
}

/** Every changed sentence of the draft, today's and the new one side by side, as Markdown. */
export function reviewPage(draft, read) {
  const today = applyDraft(Object.fromEntries(Object.keys(draft).map((file) => [file, []])), "", read)
  const parts = Object.entries(applyDraft(draft, "(day of the switch)", read)).map(([file, content]) => {
    const old = today[file].split("\n")
    let next = 0
    const rows = content.split("\n").flatMap((line, index, lines) => {
      if (line === old[next]) return next++, []
      const added = old[next] === lines[index + 1]
      return [`| ${index + 1} | ${changed(added ? "" : old[next++], line)} |`]
    })
    return `## ${file}\n\n| Line | Today | New |\n|---|---|---|\n${rows.join("\n")}`
  })
  return [
    "# Texts for the move to Cloudflare: today and new",
    "Not switched on. `{{hosting.name}}` reads \"Vercel Inc.\" today and \"Cloudflare, Inc.\" after the switch, everywhere it stands; the change in `lib/legal/operator.ts` does that. What starts with `OWNER:` is a gap: the owner's answer goes into the `.json` file next to this page, which is made from it.",
    ...parts,
  ].join("\n\n") + "\n"
}

function main() {
  const file = process.argv.slice(2).find((argument) => !argument.startsWith("--"))
  const draft = JSON.parse(readFileSync(path.resolve(file), "utf8"))
  if (process.argv.includes("--review")) return writeFileSync(path.resolve(file.replace(/\.json$/, ".md")), reviewPage(draft))
  const open = gaps(draft)
  if (open.length > 0) throw new Error(`Fill in first:\n${open.join("\n")}`)
  const files = applyDraft(draft, new Date().toISOString().slice(0, 10))
  for (const [file, content] of Object.entries(files)) writeFileSync(path.join(ROOT, file), content)
  console.log(`Changed: ${Object.keys(files).join(", ")}\nNext: pnpm gen:knowledge`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
