import { createFileRoute, notFound } from "@tanstack/react-router"

import GlobalNotFound, { load } from "@/app/global-not-found"

/** Every address no other route has. */
export const Route = createFileRoute("/$")({
  loader: async () => {
    throw notFound({ data: await load() })
  },
  notFoundComponent: ({ data }) => <GlobalNotFound {...(data as Awaited<ReturnType<typeof load>>)} />,
})
