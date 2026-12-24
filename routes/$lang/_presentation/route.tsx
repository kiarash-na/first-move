import { createFileRoute } from "@tanstack/react-router"

import PresentationLayout, * as layout from "@/app/[lang]/(presentation)/layout"
import { PageOutlet } from "@/components/page-outlet/page-outlet"
import { loadPage } from "@/lib/navigation/load-page"

/** The presentation. */
export const Route = createFileRoute("/$lang/_presentation")({
  loader: ({ params }) => loadPage(layout, { params }),
  component: function LayoutRoute() {
    return (
      <PresentationLayout {...Route.useLoaderData().data}>
        <PageOutlet />
      </PresentationLayout>
    )
  },
})
