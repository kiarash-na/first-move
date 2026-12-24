import { createFileRoute } from "@tanstack/react-router"

import ReportPage, * as page from "@/app/[lang]/(dashboard)/dashboard/report/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_dashboard/dashboard/report")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(ReportPage),
})
