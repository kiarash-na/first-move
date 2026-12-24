// @vitest-environment node
import { describe, expect, it } from "vitest"
import overview from "@/dictionaries/en/overview.json"
import OverviewPage, { generateMetadata, load } from "./page"

const props = (lang: string) => ({ params: { lang } })

describe("overview page", () => {
  it("is titled from the overview dictionary of the language", async () => {
    expect(await generateMetadata(props("en"))).toEqual({ title: overview.meta.title })
    expect(await generateMetadata(props("de"))).toEqual({ title: "Übersicht" })
  })

  it("loads the overview dictionary for the language and gates the view by an open project", async () => {
    const tree = OverviewPage(await load(props("de")))
    expect(tree.props.lang).toBe("de")
    expect(tree.props.dictionaries.overview.meta.title).toBe("Übersicht")
    const gate = tree.props.children
    expect(gate.props.module).toBeUndefined()
    expect(gate.props.children.type.name).toBe("OverviewView")
  })
})
