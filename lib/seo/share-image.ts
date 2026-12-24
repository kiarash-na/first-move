import type { Locale } from "@/lib/i18n/locales"
import type { ShareImage } from "./page-metadata"
import { siteUrl } from "./site"

/** The size of the finished share images, `public/<lang>/opengraph-image`. */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const

/** Alt text of the share image on pages that name none of their own (dashboard, mail confirm). */
export const SHARE_IMAGE_ALT = "First Move — 5GDHC screening and business models"

/** The absolute address of a language's share image. */
export function shareImageUrl(lang: Locale): string {
  return `${siteUrl()}/${lang}/opengraph-image`
}

/** The share image of pages without cards of their own. */
export function defaultShareImage(lang: Locale): ShareImage {
  return { url: shareImageUrl(lang), ...SHARE_IMAGE_SIZE, alt: SHARE_IMAGE_ALT, type: "image/png" }
}
