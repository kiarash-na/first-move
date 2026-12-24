// @vitest-environment node
import type { ReactElement } from "react"
import { describe, expect, it } from "vitest"
import { QuickCheckStep } from "./_components/quick-check-step"
import QuickCheckStepPage, { generateMetadata, load } from "./page"

const args = (step: string, lang = "en") => ({ params: { lang, step } })

type Element = ReactElement<{ children: ReactElement<Record<string, unknown>> }>

describe("Quick Check step page", () => {
  it("hands the step and its copy to the view", async () => {
    const step = (QuickCheckStepPage(await load(args("sources"))) as Element).props.children
    expect(step.type).toBe(QuickCheckStep)
    expect(step.props).toMatchObject({ step: "sources", nav: { sections: { quickCheck: "Quick Check" } } })
  })

  it("is a 404 for an unknown step or language", async () => {
    await expect(load(args("nope"))).rejects.toMatchObject({ isNotFound: true })
    await expect(load(args("area", "xx"))).rejects.toMatchObject({ isNotFound: true })
  })

  it("has a title per step and none for unknown steps", async () => {
    expect(await generateMetadata(args("area"))).toEqual({ title: "Project area · Quick Check" })
    expect(await generateMetadata(args("nope"))).toEqual({})
  })
})
