import { HeadContent, Scripts } from "@tanstack/react-router"

import { NotFoundView } from "@/components/not-found/not-found-view"
import { ReloadGuard } from "@/components/page-head/reload-guard"
import { SiteIcons } from "@/components/page-head/site-icons"
import { buttonVariants } from "@/components/ui/button"
import type { Dictionary } from "@/lib/i18n/dictionaries"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { DEFAULT_LOCALE, LOCALES } from "@/lib/i18n/locales"

/** The strings of the page: there is no locale in the address, so it speaks the default language (D-67). */
export async function load() {
  return { common: await getDictionary(DEFAULT_LOCALE, "common") }
}

/**
 * 404 for addresses no page has. It stands outside every layout, so it brings its own document and
 * the dark theme, and links to both language start pages.
 */
export default function GlobalNotFound({ common }: { common: Dictionary<"common"> }) {
  return (
    <html lang={DEFAULT_LOCALE} data-theme="dark">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <ReloadGuard />
        <meta name="robots" content="noindex" />
        <title>{`${common.notFound.title} · ${common.app.name}`}</title>
        <SiteIcons />
        <HeadContent />
      </head>
      <body className="flex min-h-dvh flex-col">
        <NotFoundView copy={common.notFound}>
          {LOCALES.map((locale) => (
            <a
              key={locale}
              href={`/${locale}`}
              hrefLang={locale}
              lang={locale}
              className={buttonVariants({ variant: "secondary" })}
            >
              {common.notFound.home} · {common.language.names[locale]}
            </a>
          ))}
        </NotFoundView>
        <Scripts />
      </body>
    </html>
  )
}
