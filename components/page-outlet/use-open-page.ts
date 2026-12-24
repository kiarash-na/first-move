"use client"

import { useMatches, useRouter } from "@tanstack/react-router"
import { useMemo, type ComponentType } from "react"

export interface OpenPage {
  View: ComponentType
  data: unknown
}

/** The page on screen, or null while its place shows a 404 page. */
export function useOpenPage(): { path: string; page: OpenPage } | null {
  const router = useRouter()
  const match = useMatches({ select: (matches) => matches.at(-1) })
  const View = match && match.status === "success" ? router.routesById[match.routeId].options.component : undefined
  const data = (match?.loaderData as { data?: unknown } | undefined)?.data
  const path = match?.pathname

  return useMemo(() => (View && path ? { path, page: { View, data } } : null), [View, data, path])
}
