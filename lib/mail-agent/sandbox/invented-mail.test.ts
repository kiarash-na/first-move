// @vitest-environment node
import { describe, expect, it } from "vitest"
import { DOCUMENT_LIMITS } from "@/lib/ai/documents/limits"
import { testConfig } from "../gates/test-utils/context"
import { inventedMail } from "./invented-mail"

const config = testConfig()

function form(fields: Record<string, string> = {}, files: File[] = []): FormData {
  const data = new FormData()
  for (const [name, value] of Object.entries({ from: "Maya@Example.com", to: "agent", subject: "Quick Check", text: "Hello", ...fields })) data.set(name, value)
  for (const file of files) data.append("files", file)
  return data
}

describe("an invented email", () => {
  it("looks like one that arrived at the chosen address, with its files", async () => {
    const invented = await inventedMail(form({}, [new File(["abc"], "plan.pdf", { type: "application/pdf" }), new File([], "")]), config, 1_000)
    expect(invented?.mail).toMatchObject({
      at: 1_000,
      inboxId: config.resend.agentInboxId,
      email: { from: "maya@example.com", to: [config.addresses.agent], authentication: { dmarc: "pass" }, attachments: [{ id: "file-1", name: "plan.pdf", size: 3, contentType: "application/pdf", inline: false }] },
    })
    expect(new TextDecoder().decode(invented?.files[0].bytes)).toBe("abc")
    expect((await inventedMail(form({ to: "human", dmarc: "fail" }), config, 0))?.mail).toMatchObject({ inboxId: "sandbox-human", email: { authentication: { dmarc: "fail" } } })
  })

  it("comes only from names that belong to nobody", async () => {
    for (const from of ["a@example.org", "a.b+c@mail.example.net", "a@village.example"]) expect(await inventedMail(form({ from }), config, 0), from).not.toBeNull()
    for (const from of ["a@gmail.com", "a@example.com.evil.org", "a@notexample.com", "a@example.com, b@gmail.com", "example.com", ""]) expect(await inventedMail(form({ from }), config, 0), from).toBeNull()
  })

  it("carries no more than an email can", async () => {
    const half = new File([new Uint8Array(DOCUMENT_LIMITS.totalBytes)], "a.bin")
    expect(await inventedMail(form({}, [half, half]), config, 0)).not.toBeNull()
    expect(await inventedMail(form({}, [half, half, new File(["x"], "b.bin")]), config, 0)).toBeNull()
  })
})
