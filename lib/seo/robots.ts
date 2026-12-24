import { LOCALES } from "@/lib/i18n/locales"
import { siteUrl } from "./site"

/** App and endpoint paths a crawler has no business with, per locale where the path is localized. */
const PRIVATE_LOCALIZED = ["/dashboard", "/mail/confirm"] as const

/** The paths no crawler should open. */
export function disallowedPaths(): string[] {
  return [...LOCALES.flatMap((lang) => PRIVATE_LOCALIZED.map((path) => `/${lang}${path}`)), "/api/"]
}

/**
 * robots.txt: the public pages are crawlable; the dashboard (a client-side app whose data lives
 * in the visitor's browser), the consent-confirm endpoint and the API are not crawled. The
 * dashboard pages also carry a noindex meta tag, which covers links a crawler cannot see here.
 */
export function robotsTxt(): string {
  return `${["User-Agent: *", "Allow: /", ...disallowedPaths().map((path) => `Disallow: ${path}`), "", `Sitemap: ${siteUrl()}/sitemap.xml`].join("\n")}\n`
}
