// @vitest-environment node
import { describe, expect, it, vi } from "vitest"
import { finish } from "./finish"

const ask = (path: string, answer: Promise<Response>) => {
  const waitUntil = vi.fn<(work: Promise<unknown>) => void>()
  return { waitUntil, response: finish(new Request(`https://site.example${path}`), answer, { waitUntil }) }
}

describe("finish", () => {
  it.each(["/api/mail/confirm", "/api/mail/inbound"])("keeps the work of %s alive until its answer is there", async (path) => {
    const answer = new Response("ok")
    let done!: (answer: Response) => void
    const { waitUntil, response } = ask(path, new Promise((resolve) => (done = resolve)))
    expect(waitUntil).toHaveBeenCalledOnce()
    done(answer)
    expect(await response).toBe(answer)
    await expect(waitUntil.mock.calls[0][0]).resolves.toBe(answer)
  })

  it("still hands on an error", async () => {
    const { waitUntil, response } = ask("/api/mail/confirm", Promise.reject(new Error("store is down")))
    await expect(response).rejects.toThrow("store is down")
    await expect(waitUntil.mock.calls[0][0]).resolves.toBeUndefined()
  })

  it("leaves pages alone", async () => {
    expect(ask("/en/nope", Promise.resolve(new Response())).waitUntil).not.toHaveBeenCalled()
  })
})
