import { createFileRoute } from "@tanstack/react-router"

import TermsPage, * as page from "@/app/[lang]/(docs)/terms/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_docs/terms")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(TermsPage),
})
