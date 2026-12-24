// @vitest-environment node
import { describe, expect, it } from "vitest"
import { keys } from "../store/keys"
import { createMemoryStore } from "../store/memory-store"
import { clearReading, gaveUp, lastCrash, noteReading } from "./crash"

describe("the note about the file being read", () => {
  it("counts the runs that died, whichever file they were at", async () => {
    const store = createMemoryStore()
    expect(await lastCrash(store, "email-1")).toBeNull()
    await noteReading(store, "email-1", 0, null)
    const first = await lastCrash(store, "email-1")
    expect(first).toEqual({ file: 0, times: 1 })
    expect(gaveUp(first)).toBe(false)
    await noteReading(store, "email-1", 3, first)
    const second = await lastCrash(store, "email-1")
    expect(second).toEqual({ file: 3, times: 2 })
    expect(gaveUp(second)).toBe(true)
    expect(await lastCrash(store, "email-2")).toBeNull()
  })

  it("is gone when nothing died, and ignored when unreadable", async () => {
    const store = createMemoryStore()
    await noteReading(store, "email-1", 0, null)
    await clearReading(store, "email-1")
    expect(await lastCrash(store, "email-1")).toBeNull()
    await store.set(keys.reading("email-1"), "something else")
    expect(await lastCrash(store, "email-1")).toBeNull()
  })
})
