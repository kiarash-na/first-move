import { createFileRoute, getRouteApi } from "@tanstack/react-router"

import DashboardLayout, * as layout from "@/app/[lang]/(dashboard)/dashboard/layout"
import DashboardNotFound from "@/app/[lang]/(dashboard)/not-found"
import { PageOutlet } from "@/components/page-outlet/page-outlet"
import { loadPage } from "@/lib/navigation/load-page"

/** The frame around every dashboard page; an unknown step shows the 404 page in its place. */
export const Route = createFileRoute("/$lang/_dashboard/dashboard")({
  loader: ({ params }) => loadPage(layout, { params }),
  component: function LayoutRoute() {
    return (
      <DashboardLayout {...Route.useLoaderData().data}>
        <PageOutlet />
      </DashboardLayout>
    )
  },
  notFoundComponent: function NotFoundRoute() {
    const { lang, notFound } = getRouteApi("/$lang/_dashboard").useLoaderData().data
    return <DashboardNotFound lang={lang} copy={notFound} />
  },
})
