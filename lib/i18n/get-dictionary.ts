import { deepMerge } from "./deep-merge"
import { dictionaryLoaders, type Area, type Dictionary } from "./dictionaries"
import { FALLBACK_LOCALE, type Locale } from "./locales"

/**
 * Loads one dictionary area. DE is deep-merged over EN, so a key missing in DE shows the EN text
 * (D-32). Only a route's `load` calls it: components get the strings as props or through the
 * `I18nProvider`, and never import the JSON.
 */
export async function getDictionary<A extends Area>(lang: Locale, area: A): Promise<Dictionary<A>> {
  const base = (await dictionaryLoaders[FALLBACK_LOCALE][area]()) as Dictionary<A>
  if (lang === FALLBACK_LOCALE) return base
  const override = await dictionaryLoaders[lang][area]()
  return deepMerge(base, override)
}
