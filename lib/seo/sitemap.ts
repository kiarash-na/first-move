import { docPath, visibleDocs } from "@/lib/docs/pages"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { AI_FEATURES_LIVE } from "@/lib/legal/ai"
import { localizedLanguages, localizedUrl } from "./metadata"

/** The legal routes; the slug equals the single path segment for all six (PLAN-DASH-12). */
const LEGAL_PATHS = ["/imprint", "/privacy", "/terms", "/cookies", "/license", "/ai"] as const

export interface SitemapRow {
  url: string
  languages: Record<string, string>
  priority: number
}

function row(lang: Locale, path: string, priority: number): SitemapRow {
  return { url: localizedUrl(lang, path), languages: localizedLanguages(path), priority }
}

/**
 * Every public page in every locale, each row naming its hreflang alternates. The dashboard, the
 * consent-confirm page and the API are absent on purpose; the unprefixed root only redirects, so
 * only the locale URLs are listed.
 */
export function sitemapRows(): SitemapRow[] {
  const pages: { path: string; priority: number }[] = [
    { path: "", priority: 1 },
    ...visibleDocs(AI_FEATURES_LIVE).map((slug) => ({ path: docPath(slug), priority: slug === "index" ? 0.8 : 0.7 })),
    { path: "/presentation", priority: 0.5 },
    ...LEGAL_PATHS.map((path) => ({ path, priority: 0.2 })),
  ]
  return LOCALES.flatMap((lang) => pages.map(({ path, priority }) => row(lang, path, priority)))
}

function rowXml({ url, languages, priority }: SitemapRow): string {
  const alternates = Object.entries(languages).map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}" />`)
  return ["<url>", `<loc>${url}</loc>`, ...alternates, `<priority>${priority}</priority>`, "</url>"].join("\n")
}

/** sitemap.xml. */
export function sitemapXml(): string {
  return `${[
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...sitemapRows().map(rowXml),
    "</urlset>",
  ].join("\n")}\n`
}
