import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { I18nProvider } from "../_components/i18n-provider"
import { PageHeader } from "../_components/page-header"
import { ProjectGate } from "../_components/project-gate"
import { AssumptionsView } from "./_components/assumptions-view"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const shell = await getDictionary(requireLocale(params.lang), "shell")
  return { title: shell.nav.items.assumptions }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const [shell, assumptions] = await Promise.all([getDictionary(lang, "shell"), getDictionary(lang, "assumptions")])
  return { lang, eyebrow: shell.nav.sections.quickCheck, title: shell.nav.items.assumptions, dictionaries: { assumptions } }
}

/** Defaults TBL-1..6, the OQ answers in use and the parameter playground (D-10, QCT-REF-1.1). */
export default function AssumptionsPage({ lang, eyebrow, title, dictionaries }: Awaited<ReturnType<typeof load>>) {
  return (
    <I18nProvider lang={lang} dictionaries={dictionaries}>
      <div className="flex flex-col gap-8">
        <PageHeader eyebrow={eyebrow} title={title} description={dictionaries.assumptions.lead} tone="cool" />
        <ProjectGate module="quickCheck">
          <AssumptionsView />
        </ProjectGate>
      </div>
    </I18nProvider>
  )
}
