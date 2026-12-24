import { createFileRoute } from "@tanstack/react-router"

import ImprintPage, * as page from "@/app/[lang]/(docs)/imprint/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_docs/imprint")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(ImprintPage),
})
