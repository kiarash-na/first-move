import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import deCommon from "@/dictionaries/de/common.json"
import de from "@/dictionaries/de/mail.json"
import en from "@/dictionaries/en/mail.json"
import { OPERATOR } from "@/lib/legal/operator"

const props = (lang: string) => ({ params: { lang } })

/** The page of a build with or without the mailboxes. */
async function pageOf(mailbox: "" | "on") {
  vi.stubEnv("MAILBOX", mailbox)
  vi.resetModules()
  const { MailboxCopyProvider } = await import("@/components/mailbox/mailbox-copy")
  const { default: MailConfirmPage, generateMetadata, load } = await import("./page")
  return {
    generateMetadata,
    async show(lang: string) {
      render(<MailboxCopyProvider copy={deCommon.mailbox}>{MailConfirmPage(await load(props(lang)))}</MailboxCopyProvider>)
    },
  }
}

afterEach(() => {
  window.location.hash = ""
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe("mail confirm page", () => {
  it("is titled from the mail copy and kept out of search engines", async () => {
    for (const [mailbox, title] of [["on", en.confirm.title], ["", en.confirm.inactive.title]] as const) {
      expect(await (await pageOf(mailbox)).generateMetadata(props("en"))).toEqual({ title, robots: { index: false, follow: false } })
    }
  })

  it("renders the title, the lead and the form with the Terms of its language", async () => {
    window.location.hash = "#t=v1.token"
    await (await pageOf("on")).show("de")
    expect(screen.getByRole("heading", { level: 1, name: de.confirm.title })).toBeInTheDocument()
    expect(screen.getByText(de.confirm.lead)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: de.confirm.terms })).toHaveAttribute("href", "/de/terms")
  })

  it("says that there is nothing to confirm while the mailbox is inactive, and has no form", async () => {
    window.location.hash = "#t=v1.token"
    await (await pageOf("")).show("de")
    expect(screen.getByRole("heading", { level: 1, name: de.confirm.inactive.title })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: `Derzeit inaktiv: ${OPERATOR.emailAgent}` })).toBeInTheDocument()
    expect(screen.queryByRole("checkbox")).toBeNull()
  })
})
