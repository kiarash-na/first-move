import { QUICK_CHECK_PAGES, type QuickCheckPage } from "@/lib/dashboard/routes"
import type { Dictionary } from "@/lib/i18n/dictionaries"
import { PageHeader } from "../../../_components/page-header"
import { ProjectGate } from "../../../_components/project-gate"
import { ResultsView } from "../_results/results-view"
import { StepView } from "../_steps/step-view"

export interface QuickCheckStepProps {
  step: QuickCheckPage
  nav: Dictionary<"shell">["nav"]
  /** The lead of each input step and the title of the results page. */
  ui: { intro: Dictionary<"quick-check">["ui"]["intro"]; results: string }
}

/** The part of a Quick Check page that depends on its step: the header and the step or the results. */
export function QuickCheckStep({ step, nav, ui }: QuickCheckStepProps) {
  const index = QUICK_CHECK_PAGES.indexOf(step)
  const results = step === "results"
  const eyebrow = results ? nav.sections.quickCheck : `${nav.sections.quickCheck} · ${String(index + 1).padStart(2, "0")}`

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={results ? ui.results : nav.items.quickCheck[step]}
        description={results ? undefined : ui.intro[step]}
        tone="cool"
      />
      <ProjectGate module="quickCheck">{results ? <ResultsView /> : <StepView step={step} />}</ProjectGate>
    </>
  )
}
