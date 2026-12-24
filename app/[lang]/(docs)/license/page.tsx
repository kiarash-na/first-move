import type { PageArgs } from "@/lib/navigation/load-page"
import { LegalDoc, legalMetadata, loadLegalDoc } from "../_components/legal/legal-doc"

export const generateMetadata = ({ params }: PageArgs) => legalMetadata("license", params.lang)
export const load = ({ params }: PageArgs) => loadLegalDoc("license", params.lang)

/** Open-source licence (PLAN-DASH-12). The text lives in `dictionaries/<lang>/license.json`. */
export default function LicensePage(props: Awaited<ReturnType<typeof load>>) {
  return <LegalDoc {...props} />
}
