declare global {
  interface Window {
    /** The page holds something that only its memory has; `reload-guard.ts` reads it. */
    pageKept?: boolean
  }
}

/**
 * From now on this page never reloads itself: it holds what a reload would lose, such as a key for
 * this tab only and the conversation held with it. The person can still reload it.
 */
export function keepPage(): void {
  if (typeof window !== "undefined") window.pageKept = true
}
