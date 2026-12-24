import type { PageArgs } from "@/lib/navigation/load-page"
import { LegalDoc, legalMetadata, loadLegalDoc } from "../_components/legal/legal-doc"

export const generateMetadata = ({ params }: PageArgs) => legalMetadata("imprint", params.lang)
export const load = ({ params }: PageArgs) => loadLegalDoc("imprint", params.lang)

/** Imprint (PLAN-DASH-12). The text lives in `dictionaries/<lang>/imprint.json`. */
export default function ImprintPage(props: Awaited<ReturnType<typeof load>>) {
  return <LegalDoc {...props} />
}
