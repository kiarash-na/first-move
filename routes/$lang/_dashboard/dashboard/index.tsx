import { createFileRoute } from "@tanstack/react-router"

import DashboardPage, * as page from "@/app/[lang]/(dashboard)/dashboard/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_dashboard/dashboard/")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(DashboardPage),
})
