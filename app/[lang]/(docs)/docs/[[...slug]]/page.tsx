import { docFromParam, docPath } from "@/lib/docs/pages"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import { AI_FEATURES_LIVE } from "@/lib/legal/ai"
import { notFound } from "@/lib/navigation"
import { publicMetadata } from "@/lib/seo/metadata"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { contentLanguage, loadDocContent } from "./_components/doc-content"
import { DocsArticle } from "./_components/docs-article"
import { DocsNav } from "./_components/docs-nav"

/** The segments after `/docs`: none for the index. */
interface DocArgs {
  params: { lang: string; slug?: string[] }
}

export async function generateMetadata({ params }: DocArgs): Promise<PageMetadata> {
  const page = docFromParam(params.slug, AI_FEATURES_LIVE)
  if (!page) return {}
  const lang = requireLocale(params.lang)
  const [docs, common] = await Promise.all([getDictionary(lang, "docs"), getDictionary(lang, "common")])
  const { title, description } = docs.pages[page]
  return { title, description, ...publicMetadata(lang, docPath(page), common.app.name) }
}

/**
 * An unknown slug, and the AI pages while the AI features are off, answer 404. The article's file
 * is loaded here, before the page renders, so the text is in the finished page and shows without
 * scripts.
 */
export async function load({ params }: DocArgs) {
  const lang = requireLocale(params.lang)
  const slug = docFromParam(params.slug, AI_FEATURES_LIVE)
  if (!slug) notFound()
  const [copy] = await Promise.all([getDictionary(lang, "docs"), loadDocContent(slug, contentLanguage(slug, lang))])
  return { lang, slug, copy, live: AI_FEATURES_LIVE }
}

/** The public docs (D-22, PLAN-AGENT-04): the page list and one article. */
export default function DocsPage({ lang, slug, copy, live }: Awaited<ReturnType<typeof load>>) {
  return (
    <main className="mx-auto w-full max-w-content flex-1 px-[clamp(20px,3.2vw,52px)] py-12 sm:py-15">
      <div className="grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
        <DocsNav lang={lang} current={slug} copy={copy} live={live} />
        <DocsArticle slug={slug} lang={lang} copy={copy} live={live} />
      </div>
    </main>
  )
}
