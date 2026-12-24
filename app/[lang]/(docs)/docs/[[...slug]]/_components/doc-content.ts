import type { MDXContent } from "mdx/types"

import type { DocSlug } from "@/lib/docs/pages"
import type { Locale } from "@/lib/i18n/locales"

type Loader = () => Promise<{ default: MDXContent }>

/**
 * The MDX file of every page and language, imported on demand. English is complete, and every page has its German translation (D-32). German stays
 * partial by type: a page added in English without a German file shows the English page with a
 * note on German routes until its loader is added here.
 */
export const DOC_CONTENT: { en: Record<DocSlug, Loader>; de: Partial<Record<DocSlug, Loader>> } = {
  en: {
    index: () => import("@/content/docs/en/index.mdx"),
    "what-is-5gdhc": () => import("@/content/docs/en/what-is-5gdhc.mdx"),
    "quick-check": () => import("@/content/docs/en/quick-check.mdx"),
    "business-plan": () => import("@/content/docs/en/business-plan.mdx"),
    "ai-plan-score": () => import("@/content/docs/en/ai-plan-score.mdx"),
    "reference-cases": () => import("@/content/docs/en/reference-cases.mdx"),
    assistant: () => import("@/content/docs/en/assistant.mdx"),
    "email-agent": () => import("@/content/docs/en/email-agent.mdx"),
    "data-and-privacy": () => import("@/content/docs/en/data-and-privacy.mdx"),
  },
  de: {
    index: () => import("@/content/docs/de/index.mdx"),
    "what-is-5gdhc": () => import("@/content/docs/de/what-is-5gdhc.mdx"),
    "quick-check": () => import("@/content/docs/de/quick-check.mdx"),
    "business-plan": () => import("@/content/docs/de/business-plan.mdx"),
    "ai-plan-score": () => import("@/content/docs/de/ai-plan-score.mdx"),
    "reference-cases": () => import("@/content/docs/de/reference-cases.mdx"),
    assistant: () => import("@/content/docs/de/assistant.mdx"),
    "email-agent": () => import("@/content/docs/de/email-agent.mdx"),
    "data-and-privacy": () => import("@/content/docs/de/data-and-privacy.mdx"),
  },
}

/** The language a page is shown in: its own when it exists, else English. */
export function contentLanguage(slug: DocSlug, lang: Locale): Locale {
  return DOC_CONTENT[lang][slug] ? lang : "en"
}

/** A promise React's `use` reads without waiting once `status` is set. */
type Content = Promise<MDXContent> & { status?: "fulfilled"; value?: MDXContent }

/** One promise per file, so every render of a page gets the same one. */
const loaded = new Map<Loader, Content>()

/**
 * The article of a page in the language it is shown in, for `use`. The route loads it before the
 * page renders, so the finished page holds the text and moving between pages never waits. On a
 * first visit the browser keeps showing the finished text until the file is there.
 */
export function loadDocContent(slug: DocSlug, shown: Locale): Promise<MDXContent> {
  const loader = DOC_CONTENT[shown][slug] ?? DOC_CONTENT.en[slug]
  const known = loaded.get(loader)
  if (known) return known
  const content: Content = loader().then((file) => file.default)
  loaded.set(loader, content)
  content.then(
    (value) => Object.assign(content, { status: "fulfilled", value }),
    () => loaded.delete(loader),
  )
  return content
}
