import { createFileRoute } from "@tanstack/react-router"

import PresentationPage, * as page from "@/app/[lang]/(presentation)/presentation/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_presentation/presentation")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(PresentationPage),
})
