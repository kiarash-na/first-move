"use client"

import { useMatches } from "@tanstack/react-router"
import { useMemo } from "react"

import { localeFromPath } from "@/lib/i18n/locale-path"
import { DEFAULT_LOCALE } from "@/lib/i18n/locales"
import { resolveHead, type PageHead } from "@/lib/seo/head"
import type { PageMetadata } from "@/lib/seo/page-metadata"

/** The head of the page on screen, and whether that page is a 404. */
export function usePageHead(): PageHead & { missing: boolean } {
  const matches = useMatches()

  return useMemo(() => {
    const chain = matches.flatMap((match) => (match.loaderData as { metadata?: PageMetadata } | undefined)?.metadata ?? [])
    const lang = localeFromPath(matches.at(-1)?.pathname ?? "") ?? DEFAULT_LOCALE
    return { ...resolveHead(chain, lang), missing: matches.some((match) => match.status === "notFound") }
  }, [matches])
}
