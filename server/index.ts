import handler from "@tanstack/react-start/server-entry"

import type { SiteEnv } from "./env"
import { respond } from "./respond"

/** The Worker behind the finished files: it only gets what is none of them. */
export default {
  fetch: (request: Request, env: SiteEnv): Promise<Response> => respond(request, (page) => handler.fetch(page), env),
}
