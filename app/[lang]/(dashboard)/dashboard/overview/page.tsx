import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { I18nProvider } from "../_components/i18n-provider"
import { ProjectGate } from "../_components/project-gate"
import { OverviewView } from "./_components/overview-view"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const overview = await getDictionary(requireLocale(params.lang), "overview")
  return { title: overview.meta.title }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  return { lang, dictionaries: { overview: await getDictionary(lang, "overview") } }
}

/**
 * The project overview (D-06, PLAN-DASH-09). The shell is static; the project is read on the
 * client once the store is ready, behind the gate's skeleton. The charts are separate chunks.
 */
export default function OverviewPage({ lang, dictionaries }: Awaited<ReturnType<typeof load>>) {
  return (
    <I18nProvider lang={lang} dictionaries={dictionaries}>
      <ProjectGate>
        <OverviewView />
      </ProjectGate>
    </I18nProvider>
  )
}
