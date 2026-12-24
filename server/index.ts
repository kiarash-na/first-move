import handler from "@tanstack/react-start/server-entry"

import type { Env } from "./env"
import { respond } from "./respond"

/** The Worker behind the finished files: it only gets what is none of them. */
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return respond(request, (page) => handler.fetch(page), env.NOINDEX === "true")
  },
}
