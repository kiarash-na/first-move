"use client"

import { Outlet } from "@tanstack/react-router"
import { Activity, useMemo, useState } from "react"

import { keepPages, type KeptPage } from "@/lib/navigation/kept-pages"
import { PageDataContext } from "./page-data"
import { useOpenPage, type OpenPage } from "./use-open-page"

/**
 * The place of the page in its layout. The last pages stay alive behind the open one
 * (`keepPages`): React hides them and stops their effects, and coming back finds every open
 * panel, tab and half-typed input as it was left.
 */
export function PageOutlet() {
  const open = useOpenPage()
  const [kept, setKept] = useState<KeptPage<OpenPage>[]>(() => (open ? keepPages([], open.path, open.page) : []))
  const shown = kept.find((entry) => entry.path === open?.path)
  const next = open && shown?.page !== open.page ? keepPages(kept, open.path, open.page) : kept
  if (next !== kept) setKept(next)

  const pages = useMemo(
    () =>
      next.map(({ path, page: { View, data } }) => (
        <Activity key={path} mode={path === open?.path ? "visible" : "hidden"}>
          <PageDataContext value={data}>
            <View />
          </PageDataContext>
        </Activity>
      )),
    [next, open?.path],
  )

  return (
    <>
      {pages}
      {open ? null : <Outlet />}
    </>
  )
}
