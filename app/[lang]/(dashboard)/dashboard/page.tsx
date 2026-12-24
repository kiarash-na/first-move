import { exampleCards } from "@/lib/dashboard/example-cards"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { I18nProvider } from "./_components/i18n-provider"
import { StartScreen } from "./_start/start-screen"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const start = await getDictionary(requireLocale(params.lang), "start")
  return { title: start.meta.title }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  return { lang, dictionaries: { start: await getDictionary(lang, "start") }, examples: exampleCards(lang) }
}

/**
 * The start screen (D-03). The example verdicts come from the real engine at build time
 * (`run()` on each example's inputs), so the static shell already shows them.
 */
export default function DashboardPage({ lang, dictionaries, examples }: Awaited<ReturnType<typeof load>>) {
  return (
    <I18nProvider lang={lang} dictionaries={dictionaries}>
      <StartScreen examples={examples} />
    </I18nProvider>
  )
}
