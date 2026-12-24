import { createFileRoute } from "@tanstack/react-router"

import WebsiteLayout, * as layout from "@/app/[lang]/(website)/layout"
import { PageOutlet } from "@/components/page-outlet/page-outlet"
import { loadPage } from "@/lib/navigation/load-page"

/** The landing page of each language. */
export const Route = createFileRoute("/$lang/_website")({
  loader: ({ params }) => loadPage(layout, { params }),
  component: function LayoutRoute() {
    return (
      <WebsiteLayout {...Route.useLoaderData().data}>
        <PageOutlet />
      </WebsiteLayout>
    )
  },
})
