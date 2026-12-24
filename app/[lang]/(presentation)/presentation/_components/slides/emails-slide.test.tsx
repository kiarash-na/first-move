import { render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { MailboxCopyProvider } from "@/components/mailbox/mailbox-copy"
import common from "@/dictionaries/en/common.json"
import en from "@/dictionaries/en/presentation.json"
import { OPERATOR } from "@/lib/legal/operator"
import { EmailsSlide } from "./emails-slide"

const copy = en.slides.emails

function show() {
  render(
    <MailboxCopyProvider copy={common.mailbox}>
      <EmailsSlide number={6} copy={copy} />
    </MailboxCopyProvider>,
  )
  return screen.getAllByRole("listitem")
}

describe("EmailsSlide", () => {
  it("shows both mailboxes with their purpose and their state, and no mail link to them", () => {
    const [agent, human] = show()
    for (const [card, address, text] of [
      [agent, OPERATOR.emailAgent, copy.agent.text],
      [human, OPERATOR.emailHuman, copy.human.text],
    ] as const) {
      expect(card).toHaveTextContent(address)
      expect(card).toHaveTextContent(text)
      expect(within(card).getByRole("button", { name: `${common.mailbox.inactive}: ${address}` })).toBeInTheDocument()
      expect(within(card).queryByRole("link")).toBeNull()
    }
  })

  it("names the address that is read today", () => {
    show()
    expect(screen.getByRole("link", { name: OPERATOR.email })).toHaveAttribute("href", `mailto:${OPERATOR.email}`)
  })
})
