import type { AnyRouter } from "@tanstack/react-router"
import { useEffect, useRef, type RefObject } from "react"

import { loadAhead } from "@/lib/navigation/load-ahead"
import { staysInDocument } from "@/lib/navigation/navigate"

/** Runs `task` when the browser has nothing better to do. */
function whenIdle(task: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(task)
    return () => window.cancelIdleCallback(id)
  }
  const id = window.setTimeout(task, 200)
  return () => window.clearTimeout(id)
}

/**
 * Loads the page of a link ahead, once the link is on screen and the browser is idle, so a click
 * shows it at once. Only pages of the same group: the others open as a new document anyway.
 */
export function usePreload(router: AnyRouter | undefined, href: string | null): RefObject<HTMLAnchorElement | null> {
  const ref = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const link = ref.current
    if (!link || !router || !href || typeof IntersectionObserver !== "function" || !staysInDocument(router, href)) return
    let cancel = () => {}
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      cancel = whenIdle(() => void loadAhead(router, href))
    })
    observer.observe(link)
    return () => {
      observer.disconnect()
      cancel()
    }
  }, [router, href])

  return ref
}
