import "@tanstack/react-start/server-only"

/** A D1 row holds at most 2,000,000 bytes. A character takes at most three bytes per code unit, so this always fits. */
export const PART_LENGTH = 600_000

/** Cuts a value into parts that each fit into one row, never through the middle of a character. */
export function splitValue(value: string, length: number = PART_LENGTH): string[] {
  const parts: string[] = []
  let start = 0
  do {
    let end = Math.min(start + length, value.length)
    if (end < value.length && value.codePointAt(end - 1)! > 0xffff) end -= 1
    parts.push(value.slice(start, end))
    start = end
  } while (start < value.length)
  return parts
}
