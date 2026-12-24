import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import de from "@/dictionaries/de/common.json"
import { OPERATOR } from "@/lib/legal/operator"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

async function show(mailbox: string) {
  vi.stubEnv("MAILBOX", mailbox)
  vi.resetModules()
  const { MailboxAddress } = await import("./mailbox-address")
  const { MailboxCopyProvider } = await import("./mailbox-copy")
  return render(
    <MailboxCopyProvider copy={de.mailbox}>
      <p>
        <MailboxAddress address={OPERATOR.emailAgent} label="An den Agenten schreiben" />
      </p>
    </MailboxCopyProvider>,
  )
}

describe("MailboxAddress", () => {
  it("is plain text with the tag while the mailboxes are inactive, never a mail link", async () => {
    const { container } = await show("")
    expect(screen.getByText(OPERATOR.emailAgent)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: `Derzeit inaktiv: ${OPERATOR.emailAgent}` })).toBeInTheDocument()
    expect(container.querySelector("a")).toBeNull()
  })

  it("is a mail link without the tag once they are switched on", async () => {
    await show("on")
    expect(screen.getByRole("link", { name: "An den Agenten schreiben" })).toHaveAttribute("href", `mailto:${OPERATOR.emailAgent}`)
    expect(screen.queryByRole("button")).toBeNull()
  })
})
