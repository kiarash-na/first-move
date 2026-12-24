// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createD1Store, deleteExpired } from "./d1"
import { PART_LENGTH } from "./split-value"
import { storeContract } from "./test-utils/contract"
import { localD1 } from "./test-utils/local-d1"

let local: Awaited<ReturnType<typeof localD1>>
const START = Date.UTC(2026, 11, 24)

beforeAll(async () => {
  local = await localD1()
}, 30_000)
afterAll(() => local?.dispose())

function make() {
  const clock = { now: START }
  return {
    clock,
    store: createD1Store(local.db, { now: () => clock.now }),
    advance: async (ms: number) => {
      clock.now += ms
    },
  }
}

const rows = async (key: string) => (await local.db.prepare("SELECT count(*) AS n FROM mail WHERE key = ?1").bind(key).first<{ n: number }>())!.n

describe("D1 store", () => {
  storeContract(make, "contract:")

  it("keeps a value larger than a row may be, and leaves no part behind", async () => {
    const { store } = make()
    const large = `${"ä".repeat(PART_LENGTH)}${"b".repeat(PART_LENGTH * 4)}`
    await store.set("large", large, { ttlMs: 1_000 })
    expect(await rows("large")).toBe(5)
    expect(await store.get("large")).toBe(large)
    await store.set("large", "small")
    expect(await store.get("large")).toBe("small")
    expect(await rows("large")).toBe(1)
    await store.set("large", large)
    expect(await store.getdel("large")).toBe(large)
    expect(await rows("large")).toBe(0)
    await expect(store.set("large", large, { ifAbsent: true })).rejects.toThrow("ifAbsent")
  })

  it("gives a one-time value to one of many takers", async () => {
    const { store } = make()
    await store.set("link", "sid")
    const taken = await Promise.all(Array.from({ length: 8 }, () => store.getdel("link")))
    expect(taken.filter((value) => value !== null)).toEqual(["sid"])
  })

  it("lets one of many writers set a marker, and counts every hit", async () => {
    const { store } = make()
    const set = await Promise.all(Array.from({ length: 8 }, () => store.set("marker", "1", { ifAbsent: true, ttlMs: 1_000 })))
    expect(set.filter(Boolean)).toHaveLength(1)
    const counts = await Promise.all(Array.from({ length: 8 }, () => store.incr("hits", 1_000)))
    expect(counts.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it("treats an expired value as missing everywhere", async () => {
    const { store, advance } = make()
    await store.set("old", "secret", { ttlMs: 1_000 })
    await advance(1_000)
    expect(await store.get("old")).toBeNull()
    expect(await store.getdel("old")).toBeNull()
    expect(await store.compareAndDelete("old", "secret")).toBe(false)
    await store.expire("old", 60_000)
    expect(await store.get("old")).toBeNull()
    expect(await store.set("old", "new", { ifAbsent: true, ttlMs: 1_000 })).toBe(true)
    expect(await store.get("old")).toBe("new")
  })

  it("writes plain whole numbers, as Redis did", async () => {
    const { store } = make()
    await store.incr("spend", 1_000, 42)
    expect(await store.get("spend")).toBe("42")
  })

  it("deletes expired rows for good, and only those", async () => {
    const { store } = make()
    await deleteExpired(local.db, START + 10 * 86_400_000)
    await store.set("gone", "x", { ttlMs: 1_000 })
    await store.set("later", "x", { ttlMs: 60_000 })
    await store.set("forever", "x")
    expect(await deleteExpired(local.db, START + 1_000)).toBe(1)
    expect([await rows("gone"), await rows("later"), await rows("forever")]).toEqual([0, 1, 1])
  })
})
