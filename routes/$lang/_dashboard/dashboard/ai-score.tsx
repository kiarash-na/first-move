import { createFileRoute } from "@tanstack/react-router"

import AiScorePage, * as page from "@/app/[lang]/(dashboard)/dashboard/ai-score/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_dashboard/dashboard/ai-score")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(AiScorePage),
})
