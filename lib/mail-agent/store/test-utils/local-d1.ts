import type { D1Database } from "@cloudflare/workers-types"
import { convertV4MiniflareOptions, Miniflare } from "miniflare"

/** A real D1 database on this machine, in memory; `dispose` ends it. */
export async function localD1(): Promise<{ db: D1Database; dispose: () => Promise<void> }> {
  const worker = { modules: true as const, script: "export default { fetch: () => new Response() }", compatibilityDate: "2026-12-17", d1Databases: ["DB"] }
  const miniflare = new Miniflare(convertV4MiniflareOptions(worker))
  return { db: (await miniflare.getD1Database("DB")) as unknown as D1Database, dispose: () => miniflare.dispose() }
}
