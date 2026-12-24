import { createRootRoute, Match, useChildMatches } from "@tanstack/react-router"

import "@fontsource-variable/archivo/wdth.css"
import "@fontsource/ibm-plex-mono/latin-400.css"
import "@/app/globals.css"

/**
 * The layouts bring their own documents, one per group of pages; every page shares the styles
 * above. `<Outlet>` would put the document inside a loading boundary here, and React cannot take
 * over a finished document from inside one, so the next route is rendered directly.
 */
export const Route = createRootRoute({
  component: function Root() {
    const routeId = useChildMatches({ select: (matches) => matches[0]?.routeId })
    return routeId ? <Match routeId={routeId} /> : null
  },
})
