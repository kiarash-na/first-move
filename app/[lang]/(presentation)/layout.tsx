import { Scripts } from "@tanstack/react-router"
import type { ReactNode } from "react"
import "@fontsource-variable/archivo/wdth-italic.css"

import { CookieNotice } from "@/components/cookie-notice/cookie-notice"
import { PageHead } from "@/components/page-head/page-head"
import { ThemeScript } from "@/components/theme/theme-script"
import { ThemeSync } from "@/components/theme/theme-sync"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { DeckBootScript } from "./_components/deck-boot-script"

/** The presentation page adds its own canonical, hreflang and cards. */
export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const common = await getDictionary(requireLocale(params.lang), "common")
  return {
    title: { default: common.app.name, template: `%s · ${common.app.name}` },
    description: common.app.slogan,
  }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const legal = await getDictionary(lang, "legal")
  return { lang, notice: legal.cookieNotice }
}

/** The cookie notice sits above the deck's bottom bar, so it never covers the slide select or the arrows. */
const NOTICE_ABOVE_DECK_BAR = "bottom-[calc(max(14px,env(safe-area-inset-bottom))_+_60px)]"

/**
 * Root layout of the presentation (PLAN-PRESENTATION-00): dark by default like the landing, but
 * with the light/dark switch in the deck's bar (owner, 2026-10-25) — the theme script applies the
 * stored choice before paint, so the static HTML stays dark and hydration matches. No site
 * header; the deck brings its own small bar. The boot script turns the stacked slides into a deck
 * before paint.
 */
export default function PresentationLayout({ children, lang, notice }: Awaited<ReturnType<typeof load>> & { children: ReactNode }) {
  return (
    <html lang={lang} data-theme="dark" suppressHydrationWarning>
      <PageHead themeColor="#070b0e">
        <ThemeScript />
        <DeckBootScript />
      </PageHead>
      <body>
        <ThemeSync />
        {children}
        <CookieNotice lang={lang} copy={notice} className={NOTICE_ABOVE_DECK_BAR} />
        <Scripts />
      </body>
    </html>
  )
}
