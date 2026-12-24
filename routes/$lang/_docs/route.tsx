import { createFileRoute } from "@tanstack/react-router"

import DocsRootLayout, * as layout from "@/app/[lang]/(docs)/layout"
import { PageOutlet } from "@/components/page-outlet/page-outlet"
import { loadPage } from "@/lib/navigation/load-page"

/** The docs, the legal pages and the mail confirm page. */
export const Route = createFileRoute("/$lang/_docs")({
  loader: ({ params }) => loadPage(layout, { params }),
  component: function LayoutRoute() {
    return (
      <DocsRootLayout {...Route.useLoaderData().data}>
        <PageOutlet />
      </DocsRootLayout>
    )
  },
})
