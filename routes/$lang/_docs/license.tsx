import { createFileRoute } from "@tanstack/react-router"

import LicensePage, * as page from "@/app/[lang]/(docs)/license/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_docs/license")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(LicensePage),
})
