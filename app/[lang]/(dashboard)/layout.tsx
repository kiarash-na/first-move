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
import { SidebarScript } from "./_components/sidebar-script"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const common = await getDictionary(requireLocale(params.lang), "common")
  return {
    title: { default: common.app.name, template: `%s · ${common.app.name}` },
    description: common.app.slogan,
    // The dashboard is a client-side app whose data lives in the visitor's browser: noindex.
    robots: { index: false, follow: false },
  }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const [common, legal] = await Promise.all([getDictionary(lang, "common"), getDictionary(lang, "legal")])
  return { lang, notFound: common.notFound, notice: legal.cookieNotice }
}

/**
 * Root layout of the app. Dark by default; the stored light/dark choice (D-16) and a collapsed
 * sidebar rail (D-59) apply before paint.
 */
export default function DashboardRootLayout({ children, lang, notice }: Pick<Awaited<ReturnType<typeof load>>, "lang" | "notice"> & { children: ReactNode }) {
  return (
    <html lang={lang} data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <PageHead>
        <ThemeScript />
        <SidebarScript />
      </PageHead>
      <body>
        <ThemeSync />
        {children}
        {/* Offset past the sidebar (md and up; 18rem, or the 4rem rail) so the notice never covers its privacy note. */}
        <CookieNotice lang={lang} copy={notice} className="md:left-[calc(var(--sidebar-width)_+_1rem)] print:hidden" />
        <Scripts />
      </body>
    </html>
  )
}
