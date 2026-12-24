import { isQuickCheckPage } from "@/lib/dashboard/routes"
import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import { notFound } from "@/lib/navigation"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { QuickCheckStep } from "./_components/quick-check-step"

type StepArgs = PageArgs<"lang" | "step">

export async function generateMetadata({ params: { lang, step } }: StepArgs): Promise<PageMetadata> {
  if (!isQuickCheckPage(step)) return {}
  const shell = await getDictionary(requireLocale(lang), "shell")
  return { title: `${shell.nav.items.quickCheck[step]} · ${shell.nav.sections.quickCheck}` }
}

/** Every Quick Check page is built in advance; an unknown step is a 404 (PLAN-DASH-00). */
export async function load({ params }: StepArgs) {
  const lang = requireLocale(params.lang)
  const { step } = params
  if (!isQuickCheckPage(step)) notFound()
  const [shell, quickCheck] = await Promise.all([getDictionary(lang, "shell"), getDictionary(lang, "quick-check")])
  return { step, nav: shell.nav, ui: { intro: quickCheck.ui.intro, results: quickCheck.ui.results.title } }
}

/**
 * A Quick Check input step (QCT-IN-00..09) or the results (QCT-KF-*). The inputs and the live
 * result read the project on the client inside the gate.
 */
export default function QuickCheckStepPage(props: Awaited<ReturnType<typeof load>>) {
  return (
    <div className="flex flex-col gap-8">
      <QuickCheckStep {...props} />
    </div>
  )
}
