import type { PageArgs } from "@/lib/navigation/load-page"
import { LegalDoc, legalMetadata, loadLegalDoc } from "../_components/legal/legal-doc"

export const generateMetadata = ({ params }: PageArgs) => legalMetadata("privacy", params.lang)
export const load = ({ params }: PageArgs) => loadLegalDoc("privacy", params.lang)

/** Privacy Policy (PLAN-DASH-12). The text lives in `dictionaries/<lang>/privacy.json`. */
export default function PrivacyPage(props: Awaited<ReturnType<typeof load>>) {
  return <LegalDoc {...props} />
}
