import type { PageArgs } from "@/lib/navigation/load-page"
import { LegalDoc, legalMetadata, loadLegalDoc } from "../_components/legal/legal-doc"

export const generateMetadata = ({ params }: PageArgs) => legalMetadata("cookies", params.lang)
export const load = ({ params }: PageArgs) => loadLegalDoc("cookies", params.lang)

/** Cookie Policy (PLAN-DASH-12). The text lives in `dictionaries/<lang>/cookies.json`. */
export default function CookiesPage(props: Awaited<ReturnType<typeof load>>) {
  return <LegalDoc {...props} />
}
