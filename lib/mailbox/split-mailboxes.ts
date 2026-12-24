import { MAILBOXES } from "@/lib/legal/operator"

export interface TextPart {
  value: string
  /** The part is the address of one of the two mailboxes, which show their state. */
  mailbox: boolean
}

const escaped = MAILBOXES.map((address) => address.replaceAll(".", "\\."))
const ADDRESS = new RegExp(`(${escaped.join("|")})`)

/** Cuts a line at the addresses of the mailboxes, so each can be drawn with its tag. */
export function splitMailboxes(text: string): TextPart[] {
  return text
    .split(ADDRESS)
    .map((value) => ({ value, mailbox: MAILBOXES.includes(value) }))
    .filter((part) => part.value !== "")
}
