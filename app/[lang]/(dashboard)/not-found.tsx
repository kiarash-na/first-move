import Link from "@/components/link/link"
import { NotFoundView } from "@/components/not-found/not-found-view"
import { Button } from "@/components/ui/button"
import type { Dictionary } from "@/lib/i18n/dictionaries"
import type { Locale } from "@/lib/i18n/locales"

/** Localized 404 for `notFound()` in dashboard routes (e.g. an unknown step). */
export default function DashboardNotFound({ lang, copy }: { lang: Locale; copy: Dictionary<"common">["notFound"] }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <NotFoundView copy={copy}>
        <Button asChild variant="secondary">
          <Link href={`/${lang}/dashboard`}>{copy.home}</Link>
        </Button>
      </NotFoundView>
    </div>
  )
}
