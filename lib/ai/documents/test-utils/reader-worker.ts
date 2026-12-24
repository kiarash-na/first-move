import { readDocument } from "../read-document"

/** A Worker that reads the posted file; `runtime.ts` builds and starts it for a test. */
const reader = {
  async fetch(request: Request): Promise<Response> {
    return Response.json(await readDocument({ name: "file", bytes: new Uint8Array(await request.arrayBuffer()) }))
  },
}

export default reader
