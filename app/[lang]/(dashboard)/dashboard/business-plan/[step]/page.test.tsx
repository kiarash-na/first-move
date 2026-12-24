// @vitest-environment node
import type { ReactElement } from "react"
import { describe, expect, it } from "vitest"
import { ProjectGate } from "../../_components/project-gate"
import { BusinessPlanStep } from "./_steps/business-plan-step"
import BusinessPlanStepPage, { generateMetadata, load } from "./page"

const args = (step: string, lang = "en") => ({ params: { lang, step } })

type Element = ReactElement<{ module: string; children: ReactElement<Record<string, unknown>> }>

describe("Business Plan step page", () => {
  it("renders the step inside the module gate", async () => {
    const gate = BusinessPlanStepPage(await load(args("reality-check", "de"))) as Element
    expect(gate.type).toBe(ProjectGate)
    expect(gate.props.module).toBe("businessPlan")
    expect(gate.props.children.type).toBe(BusinessPlanStep)
    expect(gate.props.children.props.step).toBe("reality-check")
  })

  it("is a 404 for an unknown step or language", async () => {
    await expect(load(args("area"))).rejects.toMatchObject({ isNotFound: true })
    await expect(load(args("opportunity", "xx"))).rejects.toMatchObject({ isNotFound: true })
  })

  it("has a title per step and none for unknown steps", async () => {
    expect(await generateMetadata(args("opportunity"))).toEqual({ title: "Opportunity · Business Plan" })
    expect(await generateMetadata(args("area"))).toEqual({})
  })
})
