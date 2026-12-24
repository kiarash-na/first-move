import type { AnyRouter } from "@tanstack/react-router"

import { pathOf } from "./path-of"

declare global {
  interface Window {
    /** Pages loading before they are shown; `reload-guard.ts` reads it. */
    pagesAhead?: number
  }
}

/**
 * Loads a page of this document before it is shown; true when it is ready. A page whose files are
 * gone (a newer version of the site is out) opens as a new document on a click, so the page that
 * is open stays as it is.
 */
export async function loadAhead(router: AnyRouter, href: string): Promise<boolean> {
  window.pagesAhead = (window.pagesAhead ?? 0) + 1
  try {
    const matches: { status: string }[] | undefined = await router.preloadRoute({ to: pathOf(href) })
    return matches?.every((match) => match.status !== "error") ?? false
  } finally {
    window.pagesAhead--
  }
}
