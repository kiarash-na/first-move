import { isBusinessPlanPage } from "@/lib/dashboard/routes"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import { notFound } from "@/lib/navigation"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { ProjectGate } from "../../_components/project-gate"
import { BusinessPlanStep } from "./_steps/business-plan-step"

type StepArgs = PageArgs<"lang" | "step">

export async function generateMetadata({ params: { lang, step } }: StepArgs): Promise<PageMetadata> {
  if (!isBusinessPlanPage(step)) return {}
  const shell = await getDictionary(requireLocale(lang), "shell")
  return { title: `${shell.nav.items.businessPlan[step]} · ${shell.nav.sections.businessPlan}` }
}

/** Every Business Plan step is built in advance; an unknown step is a 404 (PLAN-DASH-00). */
export async function load({ params }: StepArgs) {
  requireLocale(params.lang)
  const { step } = params
  if (!isBusinessPlanPage(step)) notFound()
  return { step }
}

/** A Business Plan step BM-STEP-01..04 (phase 10). The project is read on the client only. */
export default function BusinessPlanStepPage({ step }: Awaited<ReturnType<typeof load>>) {
  return (
    <ProjectGate module="businessPlan">
      <BusinessPlanStep step={step} />
    </ProjectGate>
  )
}
