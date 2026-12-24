import { notFound } from "@/lib/navigation/not-found"
import { isLocale, type Locale } from "./locales"

/** Guard for route params: returns the locale or answers with the 404 page. */
export function requireLocale(value: string): Locale {
  if (!isLocale(value)) notFound()
  return value
}
