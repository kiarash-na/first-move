import { createFileRoute } from "@tanstack/react-router"

import LandingPage, * as page from "@/app/[lang]/(website)/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_website/")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(LandingPage),
})
