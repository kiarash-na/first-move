import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/lib/i18n/locales"
import type { PageMetadata } from "./page-metadata"
import { SHARE_IMAGE_SIZE, shareImageUrl } from "./share-image"
import { siteUrl } from "./site"

/** Absolute URL of a public path in one locale: ("de", "/docs") → "https://www.firstmove.energy/de/docs". */
export function localizedUrl(lang: Locale, path: string): string {
  return `${siteUrl()}/${lang}${path}`
}

/**
 * hreflang targets of a public path: every locale, plus x-default at the default language — the
 * unprefixed URL only redirects (D-67), so it cannot be the x-default target itself.
 */
export function localizedLanguages(path: string): Record<string, string> {
  return Object.fromEntries([...LOCALES.map((lang) => [lang, localizedUrl(lang, path)]), ["x-default", localizedUrl(DEFAULT_LOCALE, path)]])
}

/** Canonical and hreflang links of a public page (D-19): the page itself, in its own language. */
export function localizedAlternates(lang: Locale, path: string): NonNullable<PageMetadata["alternates"]> {
  return { canonical: localizedUrl(lang, path), languages: localizedLanguages(path) }
}

/**
 * The metadata every public page shares: the canonical and hreflang links, and the Open Graph and
 * Twitter card shells. The cards take their title, description and image from the page itself
 * (`resolveHead`), so none is set here twice.
 */
export function publicMetadata(lang: Locale, path: string, siteName: string): PageMetadata {
  return {
    alternates: localizedAlternates(lang, path),
    openGraph: {
      type: "website",
      siteName,
      url: localizedUrl(lang, path),
      locale: lang === "de" ? "de_DE" : "en_US",
      alternateLocale: lang === "de" ? "en_US" : "de_DE",
      images: [{ url: shareImageUrl(lang), ...SHARE_IMAGE_SIZE, alt: siteName }],
    },
    twitter: { card: "summary_large_image" },
  }
}
