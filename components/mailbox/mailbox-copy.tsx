"use client"

import { createContext, use, type ReactNode } from "react"

import type { Dictionary } from "@/lib/i18n/dictionaries"

export type MailboxCopy = Dictionary<"common">["mailbox"]

const Copy = createContext<MailboxCopy | null>(null)

/** The words of the mailbox tag for a whole page: an address can stand deep inside a text. */
export function MailboxCopyProvider({ copy, children }: { copy: MailboxCopy; children: ReactNode }) {
  return <Copy value={copy}>{children}</Copy>
}

export function useMailboxCopy(): MailboxCopy {
  const copy = use(Copy)
  if (!copy) throw new Error("A mailbox address needs a MailboxCopyProvider around it")
  return copy
}
