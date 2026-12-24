// @vitest-environment node
import { describe, expect, it } from "vitest"
import { splitMailboxes } from "./split-mailboxes"

describe("splitMailboxes", () => {
  it("cuts a line at both addresses and keeps every character", () => {
    const line = "Mail to agent@mail.firstmove.energy, or human@mail.firstmove.energy."
    const parts = splitMailboxes(line)
    expect(parts.map((part) => part.value).join("")).toBe(line)
    expect(parts.filter((part) => part.mailbox).map((part) => part.value)).toEqual(["agent@mail.firstmove.energy", "human@mail.firstmove.energy"])
  })

  it("leaves other addresses and plain text whole", () => {
    expect(splitMailboxes("Write to email@kiara.sh.")).toEqual([{ value: "Write to email@kiara.sh.", mailbox: false }])
    expect(splitMailboxes("agent@mailXfirstmove.energy")).toEqual([{ value: "agent@mailXfirstmove.energy", mailbox: false }])
    expect(splitMailboxes("")).toEqual([])
  })
})
