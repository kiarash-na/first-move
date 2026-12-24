import type { PageArgs } from "@/lib/navigation/load-page"
import { LegalDoc, legalMetadata, loadLegalDoc } from "../_components/legal/legal-doc"

export const generateMetadata = ({ params }: PageArgs) => legalMetadata("ai", params.lang)
export const load = ({ params }: PageArgs) => loadLegalDoc("ai", params.lang)

/** AI transparency (PLAN-DASH-12). The text lives in `dictionaries/<lang>/ai.json`. */
export default function AiPage(props: Awaited<ReturnType<typeof load>>) {
  return <LegalDoc {...props} />
}
