import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import { recordedRun } from "@/lib/presentation/blind-test/recorded-run"
import Home from "./_components/Home"
import { LandingSwitch } from "./_components/LandingSwitch"
import { MobileLanding } from "./_components/mobile/MobileLanding"

/** The landing and common strings, and the recorded blind test the AI Plan Score chapter replays (PLAN-LANDING-POLISH-00 step f). */
export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const [t, common, aiScore] = await Promise.all([getDictionary(lang, "landing"), getDictionary(lang, "common"), getDictionary(lang, "ai-score")])
  return { lang, t, language: common.language, run: recordedRun(aiScore.labels) }
}

/**
 * Landing page. The finished page holds both versions: the desktop story (`Home`) from 1024 px
 * and the simpler mobile and tablet landing below it; the switch shows one by CSS and drops the
 * other after hydration (PLAN-LANDING-MOBILE-00).
 */
export default function Page({ lang, t, language, run }: Awaited<ReturnType<typeof load>>) {
  return (
    <LandingSwitch
      desktop={<Home t={t} lang={lang} language={language} run={run} />}
      mobile={<MobileLanding t={t} lang={lang} language={language} run={run} />}
    />
  )
}
