import { createFileRoute } from "@tanstack/react-router"

import AiPage, * as page from "@/app/[lang]/(docs)/ai/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_docs/ai")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(AiPage),
})
