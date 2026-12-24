import type { ReactNode } from "react"

import { getDictionary } from "@/lib/i18n/get-dictionary"
import { requireLocale } from "@/lib/i18n/require-locale"
import { AI_FEATURES_LIVE } from "@/lib/legal/ai"
import type { PageArgs } from "@/lib/navigation/load-page"
import { DashboardShell } from "./_components/dashboard-shell"
import { I18nProvider } from "./_components/i18n-provider"

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const [common, shell, calc, quickCheck, businessPlan, assistant] = await Promise.all([
    getDictionary(lang, "common"),
    getDictionary(lang, "shell"),
    getDictionary(lang, "calc"),
    getDictionary(lang, "quick-check"),
    getDictionary(lang, "business-plan"),
    AI_FEATURES_LIVE ? getDictionary(lang, "assistant") : null,
  ])
  return { lang, dictionaries: { common, shell, calc, "quick-check": quickCheck, "business-plan": businessPlan, ...(assistant && { assistant }) } }
}

/**
 * The dashboard frame for every `/[lang]/dashboard/*` route (PLAN-DASH-07): hands the shared
 * dictionary areas its route loaded to the shell. The shell is static; project data is read on
 * the client only. The `assistant` area comes along only while the AI assistant is live
 * (PLAN-AGENT-00 touch point), so nothing changes while it is dark. Another language starts a
 * new frame.
 */
export default function DashboardLayout({ children, lang, dictionaries }: Awaited<ReturnType<typeof load>> & { children: ReactNode }) {
  return (
    <I18nProvider key={lang} lang={lang} dictionaries={dictionaries}>
      <DashboardShell>{children}</DashboardShell>
    </I18nProvider>
  )
}
