import type { AnyRouter, ParsedLocation, RouterHistory } from "@tanstack/react-router"

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Set by a link that leaves the scroll position alone (the desktop landing's language switch). */
    keepScroll?: boolean
  }
}

/** One key per history entry; an entry made by a plain `#` link has none and uses its address. */
function entryKey(location: ParsedLocation): string {
  return location.state.__TSR_key ?? location.href
}

/** Jumps, never glides: `scroll-behavior: smooth` is for links inside a page. */
function jumpTo(top: number): void {
  window.scrollTo({ top, left: 0, behavior: "instant" })
}

/**
 * Where the window stands after a page swap: a new page starts at its hash or at the top, and
 * going back or forward returns to where the visitor left. It replaces the router's own scroll
 * handling, which would also jump to the top right after the first load, over the browser's
 * restored position, and keep the positions in `sessionStorage`. These live in memory only.
 */
export function managePageScroll(router: AnyRouter): void {
  // The router's own scroll listener is the only one a new router has.
  router.subscribers.clear()
  const positions = new Map<string, number>()
  let traversal = false

  const history: RouterHistory = router.history
  history.subscribe(({ action }) => {
    traversal = action.type !== "PUSH" && action.type !== "REPLACE"
  })

  router.subscribe("onBeforeLoad", ({ fromLocation }) => {
    if (fromLocation) positions.set(entryKey(fromLocation), window.scrollY)
  })

  router.subscribe("onRendered", ({ fromLocation, toLocation, pathChanged, hashChanged }) => {
    // The first load, and moves the browser makes on its own (a `#` link, back to it).
    if (!fromLocation || (!pathChanged && (traversal || !hashChanged || !toLocation.state.__TSR_key))) return
    if (traversal) {
      const saved = positions.get(entryKey(toLocation))
      if (saved !== undefined) jumpTo(saved)
      return
    }
    if (toLocation.state.keepScroll) return
    const target = toLocation.hash ? document.getElementById(toLocation.hash) : null
    if (target) target.scrollIntoView(pathChanged ? { behavior: "instant" } : undefined)
    else jumpTo(0)
  })
}
