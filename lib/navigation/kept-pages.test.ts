import { describe, expect, it } from "vitest"
import { keepPages, type KeptPage } from "./kept-pages"

function visit(...paths: string[]): string[] {
  return paths.reduce<KeptPage<string>[]>((kept, path) => keepPages(kept, path, path), []).map((entry) => entry.path)
}

describe("keepPages", () => {
  it("keeps the open page and the two before it", () => {
    expect(visit("/en/dashboard/overview", "/en/dashboard/report", "/en/dashboard/ai-score")).toHaveLength(3)
    expect(visit("/en/dashboard/overview", "/en/dashboard/report", "/en/dashboard/ai-score", "/en/dashboard/assumptions")).toEqual([
      "/en/dashboard/report",
      "/en/dashboard/ai-score",
      "/en/dashboard/assumptions",
    ])
  })

  it("counts per level: three steps of the Quick Check count as one part of the dashboard", () => {
    const steps = ["area", "buildings", "sources"].map((step) => `/en/dashboard/quick-check/${step}`)
    expect(visit("/en/dashboard/overview", ...steps, "/en/dashboard/report")).toEqual(["/en/dashboard/overview", ...steps, "/en/dashboard/report"])
    expect(visit(...steps, "/en/dashboard/quick-check/options")).toEqual([...steps.slice(1), "/en/dashboard/quick-check/options"])
  })

  it("keeps the places of the pages, so no element moves, and forgets the one used longest ago", () => {
    expect(visit("/en/dashboard/a", "/en/dashboard/b", "/en/dashboard/c", "/en/dashboard/a")).toEqual(["/en/dashboard/a", "/en/dashboard/b", "/en/dashboard/c"])
    expect(visit("/en/dashboard/a", "/en/dashboard/b", "/en/dashboard/c", "/en/dashboard/a", "/en/dashboard/d")).toEqual(["/en/dashboard/a", "/en/dashboard/c", "/en/dashboard/d"])
  })

  it("takes the newest content of a page that opens again", () => {
    const kept = keepPages(keepPages([], "/en/docs", "old"), "/en/docs", "new")
    expect(kept).toEqual([{ path: "/en/docs", page: "new", used: 2 }])
  })
})
