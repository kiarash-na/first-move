import { Scripts } from "@tanstack/react-router"
import type { ReactNode } from "react"

import { CookieNotice } from "@/components/cookie-notice/cookie-notice"
import { PageHead } from "@/components/page-head/page-head"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import { publicMetadata } from "@/lib/seo/metadata"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { JsonLd } from "./_components/json-ld"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const lang = requireLocale(params.lang)
  const [{ meta }, common] = await Promise.all([getDictionary(lang, "landing"), getDictionary(lang, "common")])
  return { title: meta.title, description: meta.description, ...publicMetadata(lang, "", common.app.name) }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const [{ meta }, common, legal] = await Promise.all([getDictionary(lang, "landing"), getDictionary(lang, "common"), getDictionary(lang, "legal")])
  return { lang, app: common.app, description: meta.description, notice: legal.cookieNotice }
}

/** Root layout of the landing page: always dark (D-16), no theme script. */
export default function WebsiteLayout({ children, lang, app, description, notice }: Awaited<ReturnType<typeof load>> & { children: ReactNode }) {
  return (
    <html lang={lang} data-theme="dark" data-scroll-behavior="smooth">
      <PageHead themeColor="#070b0e" />
      <body>
        <JsonLd lang={lang} name={app.name} slogan={app.slogan} description={description} />
        {children}
        <CookieNotice lang={lang} copy={notice} />
        <Scripts />
      </body>
    </html>
  )
}
