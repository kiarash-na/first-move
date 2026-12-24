import Link from "@/components/link/link"
import { NotFoundView } from "@/components/not-found/not-found-view"
import { Button } from "@/components/ui/button"
import type { Dictionary } from "@/lib/i18n/dictionaries"
import type { Locale } from "@/lib/i18n/locales"

/** Localized 404 for `notFound()` in docs routes (unknown slug). */
export default function DocsNotFound({ lang, copy }: { lang: Locale; copy: Dictionary<"common">["notFound"] }) {
  return (
    <NotFoundView copy={copy}>
      <Button asChild variant="secondary">
        <Link href={`/${lang}/docs`}>{copy.home}</Link>
      </Button>
    </NotFoundView>
  )
}
