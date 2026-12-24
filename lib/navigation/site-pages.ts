import { DASHBOARD_ROUTES, dashboardHref } from "@/lib/dashboard/routes"
import { docPath, visibleDocs } from "@/lib/docs/pages"
import { LOCALES } from "@/lib/i18n/locales"
import { AI_FEATURES_LIVE } from "@/lib/legal/ai"
import { LEGAL_DOCS } from "@/lib/legal/docs"

/**
 * Every page of the site in every language. The build renders them all, so the site is served as
 * finished files; the AI docs pages only while the AI features are live.
 */
export function sitePages(): string[] {
  const paths = ["", ...visibleDocs(AI_FEATURES_LIVE).map(docPath), "/presentation", ...LEGAL_DOCS.map((slug) => `/${slug}`), "/mail/confirm"]
  return LOCALES.flatMap((lang) => [...paths.map((path) => `/${lang}${path}`), ...DASHBOARD_ROUTES.map((route) => dashboardHref(lang, route))])
}
