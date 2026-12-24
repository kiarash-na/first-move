import { LOCALES } from "../i18n/locales"
import { DASHBOARD_POLICY, securityHeaders } from "./security-headers"

/** Finished images whose address has no file ending to tell their type. */
const PNG_FILES = ["/apple-icon", ...LOCALES.map((lang) => `/${lang}/opengraph-image`)]

function rule(path: string, lines: readonly string[]): string {
  return [path, ...lines.map((line) => `  ${line}`)].join("\n")
}

/**
 * The `_headers` file of the finished pages and files; the Worker sets the same headers on its own
 * answers (`server/respond.ts`). Cloudflare joins the values of every rule that matches, so the
 * dashboard's rules first take the general policy away (`!`). Only files with a hash in their name
 * may be kept for a year.
 */
export function headersFile(noindex: boolean): string {
  const general = Object.entries(securityHeaders("/", noindex)).map(([name, value]) => `${name}: ${value}`)
  const dashboard = ["! Content-Security-Policy", `Content-Security-Policy: ${DASHBOARD_POLICY}`]

  return `${[
    rule("/*", general),
    ...LOCALES.flatMap((lang) => [rule(`/${lang}/dashboard`, dashboard), rule(`/${lang}/dashboard/*`, dashboard)]),
    rule("/assets/*", ["Cache-Control: public, max-age=31536000, immutable"]),
    ...PNG_FILES.map((path) => rule(path, ["Content-Type: image/png"])),
  ].join("\n\n")}\n`
}
