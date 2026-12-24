"use client"

import { RELOAD_GUARD_SCRIPT } from "@/lib/navigation/reload-guard"

/**
 * Reloads a page once when one of its files is gone after an update. JavaScript in the finished
 * page, inert text when React renders it in the browser, like `ThemeScript`: the script of the
 * first page keeps watching for the whole visit.
 */
export function ReloadGuard() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: RELOAD_GUARD_SCRIPT }}
    />
  )
}
