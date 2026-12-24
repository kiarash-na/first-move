/** How many pages stay alive on each level of the address: the open one and the two before it. */
export const KEPT_PER_LEVEL = 3

export interface KeptPage<Page> {
  path: string
  page: Page
  /** Order of use; the highest is the open page. */
  used: number
}

/** `/en/dashboard/quick-check/area` → its levels, each with everything above it. */
function levels(path: string): string[] {
  const segments = path.split("/").filter(Boolean)
  return segments.map((_, index) => segments.slice(0, index + 1).join("/"))
}

/** True when `KEPT_PER_LEVEL` neighbours of `kept` on some level were used after it. */
function isForgotten<Page>(kept: KeptPage<Page>, all: readonly KeptPage<Page>[]): boolean {
  const own = levels(kept.path)
  return own.some((branch, depth) => {
    const parent = depth === 0 ? "" : own[depth - 1]
    const lastUse = Math.max(...all.filter((other) => levels(other.path)[depth] === branch).map((other) => other.used))
    const later = new Set(
      all
        .filter((other) => {
          const branches = levels(other.path)
          return branches.length > depth && (depth === 0 ? "" : branches[depth - 1]) === parent && branches[depth] !== branch && other.used > lastUse
        })
        .map((other) => levels(other.path)[depth]),
    )
    return later.size >= KEPT_PER_LEVEL
  })
}

/**
 * The pages to keep alive after opening `page` at `path`: the last three on every level of the
 * address, so three steps of the Quick Check stay besides three other parts of the dashboard. A
 * page keeps its place in the list, so its elements never move in the document.
 */
export function keepPages<Page>(kept: readonly KeptPage<Page>[], path: string, page: Page): KeptPage<Page>[] {
  const used = Math.max(0, ...kept.map((entry) => entry.used)) + 1
  const open = { path, page, used }
  const next = kept.some((entry) => entry.path === path) ? kept.map((entry) => (entry.path === path ? open : entry)) : [...kept, open]
  return next.filter((entry) => !isForgotten(entry, next))
}
