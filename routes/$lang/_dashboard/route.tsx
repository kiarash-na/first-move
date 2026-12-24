import { createFileRoute, Outlet } from "@tanstack/react-router"

import DashboardRootLayout, * as layout from "@/app/[lang]/(dashboard)/layout"
import { loadPage } from "@/lib/navigation/load-page"

/** The document of the dashboard. */
export const Route = createFileRoute("/$lang/_dashboard")({
  loader: ({ params }) => loadPage(layout, { params }),
  component: function LayoutRoute() {
    const { lang, notice } = Route.useLoaderData().data
    return (
      <DashboardRootLayout lang={lang} notice={notice}>
        <Outlet />
      </DashboardRootLayout>
    )
  },
})
