import type { PageMetadata } from "@/lib/seo/page-metadata"

/** What a page or a layout gets from its address: `{ params: { lang: "en" } }`. */
export interface PageArgs<Param extends string = "lang"> {
  params: Record<Param, string>
}

/** The parts of a page or layout module that run before it renders. */
interface PageLoaders<Args, Data> {
  load: (args: Args) => Promise<Data>
  /** Left out where the layout already says everything (the landing). */
  generateMetadata?: (args: Args) => Promise<PageMetadata>
}

/**
 * Runs a page's loaders for its route. The result is plain data: the build writes it into the
 * finished page, and the browser reads it there or loads it when moving between pages.
 */
export async function loadPage<Args, Data>(page: PageLoaders<Args, Data>, args: Args): Promise<{ metadata: PageMetadata; data: Data }> {
  const [metadata, data] = await Promise.all([page.generateMetadata?.(args) ?? {}, page.load(args)])
  return { metadata, data }
}
