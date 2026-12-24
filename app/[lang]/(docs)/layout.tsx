import { Scripts } from "@tanstack/react-router"
import type { ReactNode } from "react"
import "@fontsource-variable/archivo/wdth-italic.css"

import { CookieNotice } from "@/components/cookie-notice/cookie-notice"
import { MailboxCopyProvider } from "@/components/mailbox/mailbox-copy"
import { PageHead } from "@/components/page-head/page-head"
import { SiteFooter } from "@/components/site-footer/site-footer"
import { ThemeScript } from "@/components/theme/theme-script"
import { ThemeSync } from "@/components/theme/theme-sync"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { AppHeader } from "./_components/app-header"

/** Each docs and legal page adds its own canonical, hreflang and cards. */
export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const common = await getDictionary(requireLocale(params.lang), "common")
  return {
    title: { default: common.docs.metaTitle, template: `%s · ${common.app.name}` },
    description: common.app.slogan,
  }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const [common, legal] = await Promise.all([getDictionary(lang, "common"), getDictionary(lang, "legal")])
  return { lang, common, legal }
}

/** Root layout of the public MDX docs (D-22) and the legal pages. Dark by default, light/dark toggle (D-16). */
export default function DocsRootLayout({ children, lang, common, legal }: Awaited<ReturnType<typeof load>> & { children: ReactNode }) {
  return (
    <html lang={lang} data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <PageHead>
        <ThemeScript />
      </PageHead>
      <body>
        <ThemeSync />
        <div className="flex min-h-dvh flex-col">
          <AppHeader lang={lang} common={common} />
          <MailboxCopyProvider copy={common.mailbox}>{children}</MailboxCopyProvider>
          <SiteFooter lang={lang} copy={legal} />
        </div>
        <CookieNotice lang={lang} copy={legal.cookieNotice} />
        <Scripts />
      </body>
    </html>
  )
}
