import { createFileRoute } from "@tanstack/react-router"

import PrivacyPage, * as page from "@/app/[lang]/(docs)/privacy/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_docs/privacy")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(PrivacyPage),
})
