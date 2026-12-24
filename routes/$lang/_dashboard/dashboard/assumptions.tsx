import { createFileRoute } from "@tanstack/react-router"

import AssumptionsPage, * as page from "@/app/[lang]/(dashboard)/dashboard/assumptions/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_dashboard/dashboard/assumptions")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(AssumptionsPage),
})
