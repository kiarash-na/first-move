// @vitest-environment node
import { describe, expect, it } from "vitest"
import aiScore from "@/dictionaries/en/ai-score.json"
import AiScorePage, { generateMetadata, load } from "./page"

const props = (lang: string) => ({ params: { lang } })

describe("AI Plan Score page (D-71)", () => {
  it("has a localized title and description", async () => {
    expect(await generateMetadata(props("en"))).toEqual({ title: aiScore.meta.title, description: aiScore.meta.description })
  })

  it("hands its copy to the client view behind the Business Plan gate", async () => {
    const tree = AiScorePage(await load(props("en")))
    expect(tree.props.lang).toBe("en")
    expect(tree.props.dictionaries["ai-score"].title).toBe(aiScore.title)
    expect(tree.props.children.props.module).toBe("businessPlan")
  })
})
