import type { ReactNode } from "react"

import { MAILBOX_ON } from "@/lib/mailbox/mailbox-on"
import { InactiveTag } from "./inactive-tag"

/**
 * The address of one of the two mailboxes: plain text with its tag while the mailboxes are
 * inactive, a mail link (named `label`) once they are switched on. `children` draw the address in
 * another form.
 */
export function MailboxAddress({ address, className, label, children = address }: { address: string; className?: string; label?: string; children?: ReactNode }) {
  if (MAILBOX_ON) {
    return (
      <a href={`mailto:${address}`} className={className ?? "text-foreground underline decoration-1 underline-offset-4 hover:text-cool"} aria-label={label}>
        {children}
      </a>
    )
  }
  return (
    <>
      <span className={className ?? "text-foreground"}>{children}</span> <InactiveTag address={address} />
    </>
  )
}
