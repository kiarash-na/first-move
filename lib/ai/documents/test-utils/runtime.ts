import { fileURLToPath } from "node:url"
import { convertV4MiniflareOptions, Miniflare } from "miniflare"
import { build, type Rolldown } from "vite"
import type { ReadDocumentResult } from "../read-document"

const ENTRY = fileURLToPath(new URL("./reader-worker.ts", import.meta.url))

/** `readDocument` inside Cloudflare's own runtime, where for example no `Worker` can be started. */
export async function readerInRuntime() {
  const result = (await build({
    configFile: false,
    logLevel: "silent",
    resolve: { tsconfigPaths: true },
    ssr: { noExternal: true, target: "webworker" },
    build: { ssr: ENTRY, write: false, target: "esnext", rolldownOptions: { external: /^(?:node|cloudflare):/ } },
  })) as Rolldown.RolldownOutput
  const chunks = result.output.filter((file) => file.type === "chunk").sort((a, b) => Number(b.isEntry) - Number(a.isEntry))
  const miniflare = new Miniflare(
    convertV4MiniflareOptions({
      modules: chunks.map((chunk) => ({ type: "ESModule" as const, path: chunk.fileName, contents: chunk.code })),
      compatibilityDate: "2026-12-17",
      compatibilityFlags: ["nodejs_compat"],
    }),
  )
  return {
    async read(bytes: Uint8Array): Promise<ReadDocumentResult> {
      const response = await miniflare.dispatchFetch("http://reader/", { method: "POST", body: bytes as Uint8Array<ArrayBuffer> })
      return (await response.json()) as ReadDocumentResult
    },
    stop: () => miniflare.dispose(),
  }
}
