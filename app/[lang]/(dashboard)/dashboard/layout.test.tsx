// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import calcDe from "@/dictionaries/de/calc.json"
import shell from "@/dictionaries/de/shell.json"
import DashboardLayout, { load } from "./layout"

vi.mock("@/lib/legal/ai", async (original) => ({ ...(await original<typeof import("@/lib/legal/ai")>()), AI_FEATURES_LIVE: false }))

const props = (lang: string) => ({ params: { lang } })

describe("dashboard layout", () => {
  it("hands the shared dictionary areas to the client shell", async () => {
    const tree = DashboardLayout({ ...(await load(props("de"))), children: "page" })
    expect(tree.props.lang).toBe("de")
    expect(Object.keys(tree.props.dictionaries).sort()).toEqual(["business-plan", "calc", "common", "quick-check", "shell"])
    expect(tree.props.dictionaries.shell.nav.start).toBe("Alle Projekte")
    expect(tree.props.dictionaries.calc.ui.info).toBe(calcDe.ui.info)
    expect(tree.props.dictionaries.shell.nav.label).toBe(shell.nav.label)
    expect(tree.props.children.props.children).toBe("page")
    // No `assistant` area while the AI assistant is dark (`layout.live.test.tsx` covers on).
    expect(tree.props.dictionaries).not.toHaveProperty("assistant")
  })

  it("rejects an unknown language", async () => {
    await expect(load(props("fr"))).rejects.toThrow()
  })
})
