import { createFileRoute } from "@tanstack/react-router"

import BusinessPlanStepPage, * as page from "@/app/[lang]/(dashboard)/dashboard/business-plan/[step]/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_dashboard/dashboard/business-plan/$step")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(BusinessPlanStepPage),
})
