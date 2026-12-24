import type { AnyRouter } from "@tanstack/react-router"

import { sameDocument } from "./page-group"

/** The path of an internal address, without its query and hash. */
export function pathOf(href: string): string {
  return href.split(/[?#]/, 1)[0]
}

/** True when `router` can show `href` without loading a new document. */
export function staysInDocument(router: AnyRouter, href: string): boolean {
  return href.startsWith("/") && sameDocument(router.state.location.pathname, pathOf(href))
}

/** Counts the page swaps asked for, so the last click wins when an earlier page is still loading. */
let latest = 0

/**
 * Goes to an internal address: a page swap inside the group, else a new document. The page loads
 * first, so the address and the page change together. A page that can't load (a newer version of
 * the site is out) opens as a new document. A page swap starts at the top (`page-scroll.ts`)
 * unless `scroll` is false.
 */
export async function navigate(router: AnyRouter, href: string, { scroll = true }: { scroll?: boolean } = {}): Promise<void> {
  if (!staysInDocument(router, href)) return window.location.assign(href)
  const turn = ++latest
  const matches: { status: string }[] | undefined = await router.preloadRoute({ to: pathOf(href) })
  if (turn !== latest) return
  if (!matches || matches.some((match) => match.status === "error")) return window.location.assign(href)
  await router.navigate({ href, state: scroll ? {} : { keepScroll: true } })
}
