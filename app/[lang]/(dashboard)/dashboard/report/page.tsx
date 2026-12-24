import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { I18nProvider } from "../_components/i18n-provider"
import { ProjectGate } from "../_components/project-gate"
import { ReportView } from "./_components/report-view"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const report = await getDictionary(requireLocale(params.lang), "report")
  return { title: report.meta.title }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const [report, assumptions] = await Promise.all([getDictionary(lang, "report"), getDictionary(lang, "assumptions")])
  return { lang, dictionaries: { report, assumptions } }
}

/**
 * The report of the open project (D-09, D-70). The shell is static; the project is read on the
 * client once the store is ready, behind the gate's skeleton, like every dashboard page.
 */
export default function ReportPage({ lang, dictionaries }: Awaited<ReturnType<typeof load>>) {
  return (
    <I18nProvider lang={lang} dictionaries={dictionaries}>
      <ProjectGate>
        <ReportView />
      </ProjectGate>
    </I18nProvider>
  )
}
