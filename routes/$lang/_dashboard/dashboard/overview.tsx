import { createFileRoute } from "@tanstack/react-router"

import OverviewPage, * as page from "@/app/[lang]/(dashboard)/dashboard/overview/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_dashboard/dashboard/overview")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(OverviewPage),
})
