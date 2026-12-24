import type { AnyRouter } from "@tanstack/react-router"

import { pathOf } from "./path-of"

declare global {
  interface Window {
    /** Parts loading before anybody asked for them; `reload-guard.ts` reads it. */
    pagesAhead?: number
  }
}

/** Runs `load` as something the open page can do without: a missing file does not reload it. */
export async function ahead<T>(load: () => Promise<T>): Promise<T> {
  window.pagesAhead = (window.pagesAhead ?? 0) + 1
  try {
    return await load()
  } finally {
    window.pagesAhead--
  }
}

/**
 * Loads a page of this document before it is shown; true when it is ready. A page whose files are
 * gone (a newer version of the site is out) opens as a new document on a click, so the page that
 * is open stays as it is.
 */
export async function loadAhead(router: AnyRouter, href: string): Promise<boolean> {
  const matches: { status: string }[] | undefined = await ahead(() => router.preloadRoute({ to: pathOf(href) }))
  return matches?.every((match) => match.status !== "error") ?? false
}
