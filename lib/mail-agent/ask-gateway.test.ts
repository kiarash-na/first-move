// @vitest-environment node
import { describe, expect, it } from "vitest"
import { askGateway } from "./ask-gateway"
import { fakeAi } from "./test-utils/fake-ai"

describe("askGateway", () => {
  it("asks one provider only, with the header for zero data retention, keeps no text in a log and no cache, and hands the answer on as it is, errors too", async () => {
    const { ai, calls } = fakeAi({ ok: 1 }, 429)
    const ask = () => askGateway(ai, { gatewayId: "gate", model: "a/b", provider: "a", input: { x: 1 } })
    expect(await (await ask()).json()).toEqual({ ok: 1 })
    expect((await ask()).status).toBe(429)
    expect(calls[0]).toEqual({
      model: "a/b",
      input: { x: 1 },
      options: { gateway: { id: "gate", collectLog: false, skipCache: true }, extraHeaders: { "cf-aig-allowed-providers": "a", "cf-aig-zdr": "true" }, returnRawResponse: true },
    })
  })
})
