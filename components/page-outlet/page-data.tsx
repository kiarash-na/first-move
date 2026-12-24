"use client"

import { createContext, useContext, useMemo, type ComponentType } from "react"

/** The data the open page's route loaded; `PageOutlet` provides it. */
export const PageDataContext = createContext<unknown>(null)

/**
 * Makes a route's component from a page: it hands the page what its route loaded. The page
 * element stays the same while the data does, so nothing on the page renders again when the
 * router does (the landing's switch relies on it, `LandingSwitch.tsx`).
 */
export function pageView<Data extends object>(Page: ComponentType<Data>) {
  return function PageView() {
    const data = useContext(PageDataContext) as Data
    return useMemo(() => <Page {...data} />, [data])
  }
}
