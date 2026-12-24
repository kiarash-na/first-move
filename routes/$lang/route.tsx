import { createFileRoute, notFound, Outlet } from "@tanstack/react-router"

import GlobalNotFound, { load } from "@/app/global-not-found"
import { isLocale } from "@/lib/i18n/locales"

/**
 * The language of the address; anything else in its place (`/x.y/docs`) is no page. Checked before
 * the pages below start to load, so this answer is the one that counts.
 */
export const Route = createFileRoute("/$lang")({
  beforeLoad: async ({ params }) => {
    if (!isLocale(params.lang)) throw notFound({ data: await load() })
  },
  component: Outlet,
  notFoundComponent: ({ data }) => <GlobalNotFound {...(data as Awaited<ReturnType<typeof load>>)} />,
})
