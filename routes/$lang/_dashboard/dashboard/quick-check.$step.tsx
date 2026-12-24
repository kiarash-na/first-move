import { createFileRoute } from "@tanstack/react-router"

import QuickCheckStepPage, * as page from "@/app/[lang]/(dashboard)/dashboard/quick-check/[step]/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_dashboard/dashboard/quick-check/$step")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(QuickCheckStepPage),
})
