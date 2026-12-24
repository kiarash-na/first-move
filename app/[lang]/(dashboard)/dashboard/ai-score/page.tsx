import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { I18nProvider } from "../_components/i18n-provider"
import { ProjectGate } from "../_components/project-gate"
import { AiScoreView } from "./_components/ai-score-view"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const aiScore = await getDictionary(requireLocale(params.lang), "ai-score")
  return { title: aiScore.meta.title, description: aiScore.meta.description }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  return { lang, dictionaries: { "ai-score": await getDictionary(lang, "ai-score") } }
}

/**
 * The AI Plan Score of the open project (PLAN-AI-SCORE-00, D-71): a separate AI scoring of the
 * Business Plan. Agent UI: it may import the AI layer (`boundary.test.ts`). The shell is static;
 * the project is read on the client behind the gate's skeleton, like every dashboard page.
 */
export default function AiScorePage({ lang, dictionaries }: Awaited<ReturnType<typeof load>>) {
  return (
    <I18nProvider lang={lang} dictionaries={dictionaries}>
      <ProjectGate module="businessPlan">
        <AiScoreView />
      </ProjectGate>
    </I18nProvider>
  )
}
