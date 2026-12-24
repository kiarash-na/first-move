"use client"

import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react"

import { MAILBOX_SETUP, OPERATOR } from "@/lib/legal/operator"
import { placeBubble } from "@/lib/mailbox/place-bubble"
import { useMailboxCopy } from "./mailbox-copy"
import { Valve } from "./valve"
import "./mailbox.css"

/** Long enough to move the mouse from the tag to the link in its bubble. */
const LEAVE_MS = 180

/**
 * "Currently inactive" beside the address of a mailbox. Its bubble says why and who helps. It opens
 * under the mouse, on keyboard focus and on a tap; a click keeps it open. Esc, a second click, a
 * press outside or moving the focus away closes it. The bubble follows the tag in the document, so
 * Tab goes on to its links, and it stands in the browser's top layer, so nothing cuts it off.
 */
export function InactiveTag({ address }: { address: string }) {
  const copy = useMailboxCopy()
  const id = useId()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLSpanElement>(null)
  const tag = useRef<HTMLButtonElement>(null)
  const bubble = useRef<HTMLSpanElement>(null)
  const kept = useRef(false)
  const returning = useRef(false)
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = (keep: boolean) => {
    clearTimeout(leaving.current)
    kept.current ||= keep
    setOpen(true)
  }
  const close = () => {
    clearTimeout(leaving.current)
    kept.current = false
    setOpen(false)
  }

  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape") return
    event.preventDefault()
    if (bubble.current?.contains(document.activeElement)) {
      returning.current = true
      tag.current?.focus()
      returning.current = false
    }
    close()
  })
  const onPressOutside = useEffectEvent((event: Event) => {
    if (!root.current?.contains(event.target as Node)) close()
  })

  useEffect(() => () => clearTimeout(leaving.current), [])

  useLayoutEffect(() => {
    const box = bubble.current
    if (!open || !box) return
    // Browsers without a top layer show it as a fixed box.
    box.showPopover?.()
    const place = () => {
      const { left, top } = placeBubble(tag.current!.getBoundingClientRect(), box.getBoundingClientRect(), { width: document.documentElement.clientWidth, height: window.innerHeight })
      box.style.left = `${left}px`
      box.style.top = `${top}px`
    }
    place()
    window.addEventListener("scroll", place, { capture: true, passive: true })
    window.addEventListener("resize", place)
    document.addEventListener("keydown", onEscape)
    document.addEventListener("pointerdown", onPressOutside)
    return () => {
      window.removeEventListener("scroll", place, { capture: true })
      window.removeEventListener("resize", place)
      document.removeEventListener("keydown", onEscape)
      document.removeEventListener("pointerdown", onPressOutside)
    }
  }, [open])

  const mouse = (event: PointerEvent) => event.pointerType === "mouse"

  return (
    <span
      ref={root}
      className="mailbox-tag"
      data-open={open || undefined}
      onPointerEnter={(event) => mouse(event) && show(false)}
      onPointerLeave={(event) => {
        if (mouse(event) && !kept.current) leaving.current = setTimeout(close, LEAVE_MS)
      }}
      onBlur={(event: FocusEvent) => {
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) close()
      }}
    >
      <button
        ref={tag}
        type="button"
        className="mailbox-tag__button"
        aria-label={`${copy.inactive}: ${address}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-describedby={open ? `${id}-why` : undefined}
        onFocus={(event) => !returning.current && event.currentTarget.matches(":focus-visible") && show(true)}
        onClick={() => (open && kept.current ? close() : show(true))}
      >
        <Valve />
        {copy.inactive}
      </button>
      {open ? (
        <span ref={bubble} id={id} popover="manual" className="mailbox-tag__bubble">
          <span id={`${id}-why`}>{copy.why}</span>{" "}
          {copy.help.split(/(\{site\}|\{email\})/).map((part) => {
            if (part === "{site}") return <a key={part} href={MAILBOX_SETUP.url} rel="noopener noreferrer">{MAILBOX_SETUP.name}</a>
            if (part === "{email}") return <a key={part} href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
            return part
          })}
        </span>
      ) : null}
    </span>
  )
}
