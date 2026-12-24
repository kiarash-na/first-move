// @vitest-environment node
import { describe, expect, it } from "vitest"

import de from "@/dictionaries/de/license.json"
import en from "@/dictionaries/en/license.json"
import { LegalDoc } from "../_components/legal/legal-doc"
import LicensePage, { generateMetadata, load } from "./page"

const props = (lang: string) => ({ params: { lang } })

describe("license page", () => {
  it("titles the page from its document, per language", async () => {
    const meta = await generateMetadata(props("en"))
    expect(meta).toMatchObject({ title: en.meta.title, description: en.meta.description })
    expect(meta.alternates).toMatchObject({ canonical: "https://www.firstmove.energy/en/license" })
    expect((await generateMetadata(props("de"))).title).toBeTruthy()
  })

  it("renders the shared legal document for its slug and language", async () => {
    const tree = LicensePage(await load(props("de")))
    expect(tree.type).toBe(LegalDoc)
    expect(tree.props).toMatchObject({ slug: "license", lang: "de", doc: { meta: de.meta } })
  })
})
