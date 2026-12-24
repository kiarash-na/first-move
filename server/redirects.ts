import { withLocale } from "@/lib/i18n/locale-path"
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/lib/i18n/locales"
import { pickLocale } from "@/lib/i18n/pick-locale"

/** Paths that keep their address: endpoints, pages with their language, and files (a dot, the touch icon). */
const UNTOUCHED = /^\/(?:api(?:\/|$)|(?:en|de)(?:\/|$)|assets\/|apple-icon|.*\.)/

/** One address per page: `/en/docs/` → `/en/docs`, `//en` → `/en`. */
export function tidyRedirect(url: URL): Response | null {
  const tidy = url.pathname.replace(/\/{2,}/g, "/").replace(/(?<=.)\/$/, "")
  if (tidy === url.pathname) return null
  return new Response(null, { status: 308, headers: { Location: new URL(tidy + url.search, url.origin).href } })
}

/** A character the router reads in an address but writes back as it is, while browsers encode it. */
const CARET = /\^|%5e/gi

/**
 * The address to render instead of one with `^`, which no page has: the router would redirect it to
 * itself without end. `_` stands in no address either, so the page is the missing one.
 */
export function withoutCaret(request: Request, url: URL): Request {
  const path = url.pathname.replace(CARET, "_")
  return path === url.pathname ? request : new Request(new URL(path, url.origin), request)
}

function cookieValue(request: Request, name: string): string | undefined {
  const pair = request.headers
    .get("Cookie")
    ?.split(/;\s*/)
    .find((entry) => entry.startsWith(`${name}=`))
  return pair?.slice(name.length + 1)
}

/**
 * Sends a path without a language to `/de/…`, or to `/en/…` when the language cookie says so
 * (D-67), and remembers the choice.
 */
export function localeRedirect(request: Request, url: URL): Response | null {
  if (UNTOUCHED.test(url.pathname)) return null
  const locale = pickLocale(cookieValue(request, LOCALE_COOKIE))
  return new Response(null, {
    status: 307,
    headers: {
      Location: new URL(withLocale(url.pathname, locale) + url.search, url.origin).href,
      "Set-Cookie": `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=lax`,
    },
  })
}
