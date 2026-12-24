import { getDictionary } from "@/lib/i18n/get-dictionary"
import { withLocale } from "@/lib/i18n/locale-path"
import { requireLocale } from "@/lib/i18n/require-locale"
import type { PageArgs } from "@/lib/navigation/load-page"
import type { PageMetadata } from "@/lib/seo/page-metadata"
import { ConfirmForm } from "./_components/confirm-form"

export async function generateMetadata({ params }: PageArgs): Promise<PageMetadata> {
  const mail = await getDictionary(requireLocale(params.lang), "mail")
  return { title: mail.confirm.title, robots: { index: false, follow: false } }
}

export async function load({ params }: PageArgs) {
  const lang = requireLocale(params.lang)
  const mail = await getDictionary(lang, "mail")
  return { lang, sender: mail.sender.name, copy: mail.confirm }
}

/**
 * The consent page behind the confirm email's link (PLAN-AGENT-06 step 8, D-54). A static shell:
 * the token stays in the fragment and only the form reads it, after mount.
 */
export default function MailConfirmPage({ lang, sender, copy }: Awaited<ReturnType<typeof load>>) {
  return (
    <main className="mx-auto flex w-full max-w-content flex-1 flex-col gap-8 px-[clamp(20px,3.2vw,52px)] py-12 sm:py-15">
      <header className="flex flex-col items-start gap-5">
        <p className="font-mono text-xs tracking-[0.06em] text-muted-foreground uppercase">{sender}</p>
        <h1 className="max-w-[24ch] text-[clamp(25px,3vw,35px)] leading-[1.1] font-[560] tracking-[-0.04em] [font-stretch:84%]">
          {copy.title}
        </h1>
        <p className="max-w-[68ch] text-lg leading-relaxed text-text-secondary">{copy.lead}</p>
      </header>
      <ConfirmForm copy={copy} termsHref={withLocale("/terms", lang)} />
    </main>
  )
}
