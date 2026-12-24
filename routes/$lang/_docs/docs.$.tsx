import { createFileRoute, getRouteApi } from "@tanstack/react-router"

import DocsPage, * as page from "@/app/[lang]/(docs)/docs/[[...slug]]/page"
import DocsNotFound from "@/app/[lang]/(docs)/not-found"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

/** The docs index and its articles; an unknown one shows the 404 page inside the docs layout. */
export const Route = createFileRoute("/$lang/_docs/docs/$")({
  loader: ({ params: { lang, _splat } }) => loadPage(page, { params: { lang, slug: _splat?.split("/").filter(Boolean) } }),
  component: pageView(DocsPage),
  notFoundComponent: function NotFoundRoute() {
    const { lang, common } = getRouteApi("/$lang/_docs").useLoaderData().data
    return <DocsNotFound lang={lang} copy={common.notFound} />
  },
})
