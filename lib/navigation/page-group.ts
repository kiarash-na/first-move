import { isLocale } from "@/lib/i18n/locales"
import { LEGAL_DOCS } from "@/lib/legal/docs"

/**
 * The four parts of the site, each with its own root layout, styles and scripts. Moving inside one
 * swaps only the page; moving to another loads a new document, so no part's styles reach the next.
 */
export type PageGroup = "website" | "docs" | "presentation" | "dashboard"

const DOCS_SECTIONS: readonly string[] = ["docs", "mail", ...LEGAL_DOCS]

/** The group of a pathname, or null for a path without pages. */
export function pageGroup(pathname: string): PageGroup | null {
  const [lang, section] = pathname.split("/").filter(Boolean)
  if (!isLocale(lang)) return null
  if (section === undefined) return "website"
  if (section === "dashboard" || section === "presentation") return section
  return DOCS_SECTIONS.includes(section) ? "docs" : null
}

/** True when a link from one pathname to another keeps the document. */
export function sameDocument(from: string, to: string): boolean {
  const group = pageGroup(from)
  return group !== null && group === pageGroup(to)
}
