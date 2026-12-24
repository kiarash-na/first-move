"use client"

import { useRouter } from "@tanstack/react-router"
import { useCallback, type ComponentProps, type MouseEvent } from "react"

import { navigate, staysInDocument } from "@/lib/navigation/navigate"
import { useMergedRef } from "./use-merged-ref"
import { usePreload } from "./use-preload"

export interface LinkProps extends Omit<ComponentProps<"a">, "href"> {
  href: string
  /** False: the page is not loaded ahead when the link comes into view. */
  prefetch?: boolean
  /** False: the next page keeps the scroll position. */
  scroll?: boolean
}

/** A click the browser should handle itself: a new tab, a download, another button. */
function isBrowserClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  const { target, download } = event.currentTarget
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (target !== "" && target !== "_self") || download !== ""
}

/**
 * A link to a page of the site. Inside a group of pages (`lib/navigation/page-group.ts`) it swaps
 * the page without a new document and loads it ahead once the link is visible; to anywhere else
 * it is a plain link.
 */
export default function Link({ href, prefetch = true, scroll = true, onClick, ref, ...props }: LinkProps) {
  const router = useRouter({ warn: false })
  const preloadRef = usePreload(router, prefetch ? href : null)

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event)
      if (event.defaultPrevented || !router || isBrowserClick(event) || !staysInDocument(router, href)) return
      event.preventDefault()
      void navigate(router, href, { scroll })
    },
    [router, href, scroll, onClick],
  )

  return <a {...props} ref={useMergedRef(preloadRef, ref)} href={href} onClick={handleClick} />
}
