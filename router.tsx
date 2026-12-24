import { createRouter } from "@tanstack/react-router"

import { announcePages } from "@/lib/navigation/announce-page"
import { managePageScroll } from "@/lib/navigation/page-scroll"
import { routeTree } from "./routeTree.gen"

/**
 * The router of the site, one per request on the server and one per visit in the browser. What a
 * route loaded stays loaded for the visit: pages are finished files, so nothing gets out of date.
 */
export function getRouter() {
  const router = createRouter({
    routeTree,
    trailingSlash: "never",
    defaultStaleTime: Infinity,
    defaultGcTime: Infinity,
    defaultPreloadStaleTime: Infinity,
    defaultPreloadGcTime: Infinity,
    // No page reads the query, so it passes through as it came instead of being rewritten.
    parseSearch: (query) => (query ? { query } : {}),
    stringifySearch: ({ query }) => query ?? "",
  })
  if (typeof document !== "undefined") {
    managePageScroll(router)
    announcePages(router)
  }
  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
