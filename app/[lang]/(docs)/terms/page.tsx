import type { PageArgs } from "@/lib/navigation/load-page"
import { LegalDoc, legalMetadata, loadLegalDoc } from "../_components/legal/legal-doc"

export const generateMetadata = ({ params }: PageArgs) => legalMetadata("terms", params.lang)
export const load = ({ params }: PageArgs) => loadLegalDoc("terms", params.lang)

/** Terms of Use (PLAN-DASH-12). The text lives in `dictionaries/<lang>/terms.json`. */
export default function TermsPage(props: Awaited<ReturnType<typeof load>>) {
  return <LegalDoc {...props} />
}
