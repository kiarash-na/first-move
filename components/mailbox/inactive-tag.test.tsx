import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import en from "@/dictionaries/en/common.json"
import { OPERATOR } from "@/lib/legal/operator"
import { InactiveTag } from "./inactive-tag"
import { MailboxCopyProvider } from "./mailbox-copy"

beforeEach(() => {
  // jsdom hides a popover like a browser, but cannot show one.
  HTMLElement.prototype.showPopover = function () {
    this.style.display = "block"
  }
  render(
    <MailboxCopyProvider copy={en.mailbox}>
      <InactiveTag address={OPERATOR.emailAgent} />
      <button type="button">next</button>
    </MailboxCopyProvider>,
  )
})
afterEach(() => vi.useRealTimers())

const tag = () => screen.getByRole("button", { name: /Currently inactive/ })
const why = () => screen.queryByText(en.mailbox.why)
const site = () => screen.getByRole("link", { name: "kiara.sh" })
const mail = () => screen.getByRole("link", { name: OPERATOR.email })
const touch = (element: Element) => {
  fireEvent.pointerEnter(element, { pointerType: "touch" })
  fireEvent.pointerDown(element, { pointerType: "touch" })
  fireEvent.click(element)
}

describe("InactiveTag", () => {
  it("names its address and keeps the bubble away until somebody asks", () => {
    expect(tag()).toHaveAccessibleName(`Currently inactive: ${OPERATOR.emailAgent}`)
    expect(tag()).toHaveAttribute("aria-expanded", "false")
    expect(why()).toBeNull()
  })

  it("opens under the mouse, stays while the mouse moves to the link, and closes after it", () => {
    vi.useFakeTimers()
    fireEvent.pointerEnter(tag(), { pointerType: "mouse" })
    expect(why()).toBeInTheDocument()
    expect(site()).toHaveAttribute("href", "https://kiara.sh/")
    expect(mail()).toHaveAttribute("href", "mailto:email@kiara.sh")
    const root = tag().parentElement!
    fireEvent.pointerLeave(root, { pointerType: "mouse" })
    act(() => void vi.advanceTimersByTime(100))
    fireEvent.pointerEnter(root, { pointerType: "mouse" })
    act(() => void vi.advanceTimersByTime(1_000))
    expect(why()).toBeInTheDocument()
    fireEvent.pointerLeave(root, { pointerType: "mouse" })
    act(() => void vi.advanceTimersByTime(1_000))
    expect(why()).toBeNull()
  })

  it("opens on keyboard focus, lets Tab go through its links and closes behind them", async () => {
    const user = userEvent.setup()
    await user.tab()
    expect(tag()).toHaveFocus()
    expect(tag()).toHaveAttribute("aria-expanded", "true")
    expect(tag()).toHaveAccessibleDescription(en.mailbox.why)
    await user.tab()
    expect(site()).toHaveFocus()
    await user.tab()
    expect(mail()).toHaveFocus()
    await user.tab()
    expect(screen.getByRole("button", { name: "next" })).toHaveFocus()
    expect(why()).toBeNull()
  })

  it("closes with Esc and gives the focus back to the tag, without opening again", async () => {
    const user = userEvent.setup()
    await user.tab()
    await user.tab()
    await user.keyboard("{Escape}")
    expect(why()).toBeNull()
    expect(tag()).toHaveFocus()
    await user.keyboard("{Enter}")
    expect(why()).toBeInTheDocument()
    await user.keyboard("{Enter}")
    expect(why()).toBeNull()
  })

  it("opens with a tap, and closes with a second one or a tap elsewhere", () => {
    touch(tag())
    expect(why()).toBeInTheDocument()
    touch(site())
    expect(why()).toBeInTheDocument()
    touch(tag())
    expect(why()).toBeNull()
    touch(tag())
    fireEvent.pointerDown(document.body, { pointerType: "touch" })
    expect(why()).toBeNull()
  })

  it("stays after a mouse click, also when the mouse leaves", () => {
    vi.useFakeTimers()
    const root = tag().parentElement!
    fireEvent.pointerEnter(tag(), { pointerType: "mouse" })
    fireEvent.click(tag())
    fireEvent.pointerLeave(root, { pointerType: "mouse" })
    act(() => void vi.advanceTimersByTime(1_000))
    expect(why()).toBeInTheDocument()
    fireEvent.click(tag())
    expect(why()).toBeNull()
  })
})
