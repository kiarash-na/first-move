import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import { AI_FEATURES_LIVE, AI_PLAN_SCORE_LIVE, aiStatus, type AiStatus } from "@/lib/legal/ai"
import type { LegalSlug } from "@/lib/legal/docs"
import type { LegalDocCopy } from "@/lib/legal/types"
import { publicMetadata } from "@/lib/seo/metadata"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { AiProviders } from "./ai-providers"
import { LegalPage } from "./legal-page"
import { ThirdPartyTable } from "./third-party-table"

/** The AI page carries a status line for each state of the features (`lib/legal/ai.ts`). */
type AiDocCopy = LegalDocCopy & { status: Record<AiStatus, string> }

async function loadDoc(slug: LegalSlug, lang: ReturnType<typeof requireLocale>): Promise<LegalDocCopy> {
  return (await getDictionary(lang, slug)) as unknown as LegalDocCopy
}

/** The slug equals the single path segment for all six legal routes, so it is the canonical path. */
export async function legalMetadata(slug: LegalSlug, rawLang: string): Promise<PageMetadata> {
  const lang = requireLocale(rawLang)
  const [{ meta }, common] = await Promise.all([loadDoc(slug, lang), getDictionary(lang, "common")])
  return { title: meta.title, description: meta.description, ...publicMetadata(lang, `/${slug}`, common.app.name) }
}

/** Loads one of the six legal documents and the labels they share. */
export async function loadLegalDoc(slug: LegalSlug, rawLang: string) {
  const lang = requireLocale(rawLang)
  const [doc, legal] = await Promise.all([loadDoc(slug, lang), getDictionary(lang, "legal")])
  return { slug, lang, doc, legal }
}

/** Shared body of the six legal routes: the document with its extras. */
export function LegalDoc({ slug, lang, doc, legal }: Awaited<ReturnType<typeof loadLegalDoc>>) {
  const status =
    slug === "ai" ? (doc as AiDocCopy).status[aiStatus(AI_FEATURES_LIVE, AI_PLAN_SCORE_LIVE)] : undefined
  const after =
    slug === "license"
      ? { "third-party": <ThirdPartyTable copy={legal.thirdParty} /> }
      : slug === "ai"
        ? { "how-it-runs": <AiProviders copy={legal.aiProviders} /> }
        : undefined

  return <LegalPage doc={doc} lang={lang} legal={legal} status={status} after={after} />
}
