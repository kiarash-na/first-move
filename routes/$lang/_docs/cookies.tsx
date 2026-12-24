import { createFileRoute } from "@tanstack/react-router"

import CookiesPage, * as page from "@/app/[lang]/(docs)/cookies/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_docs/cookies")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(CookiesPage),
})
