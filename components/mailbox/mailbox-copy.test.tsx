import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import en from "@/dictionaries/en/common.json"
import { MailboxCopyProvider, useMailboxCopy } from "./mailbox-copy"

const Word = () => <p>{useMailboxCopy().inactive}</p>

describe("MailboxCopyProvider", () => {
  it("hands the words down to an address deep inside a page", () => {
    render(
      <MailboxCopyProvider copy={en.mailbox}>
        <main>
          <Word />
        </main>
      </MailboxCopyProvider>,
    )
    expect(screen.getByText("Currently inactive")).toBeInTheDocument()
  })

  it("fails loudly on a page without them, so a build never shows an address without its state", () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    expect(() => render(<Word />)).toThrow("MailboxCopyProvider")
    vi.restoreAllMocks()
  })
})
