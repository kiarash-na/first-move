import { Bot, Mail, UserRound } from "lucide-react"
import type { CSSProperties } from "react"
import { MailboxAddress } from "@/components/mailbox/mailbox-address"
import type { Dictionary } from "@/lib/i18n/dictionaries"
import { interpolate } from "@/lib/i18n/interpolate"
import { OPERATOR } from "@/lib/legal/operator"
import { SlideHeading } from "../slide-heading"

type Copy = Dictionary<"presentation">["slides"]["emails"]

/**
 * Slide 6: the two mailboxes (lib/legal/operator.ts), one for an AI agent and one for a person,
 * each with its state, and the address that is read today.
 */
export function EmailsSlide({ number, copy }: { number: number; copy: Copy }) {
  const cards = [
    { key: "agent", address: OPERATOR.emailAgent, icon: Bot, tone: "cool", ...copy.agent },
    { key: "human", address: OPERATOR.emailHuman, icon: UserRound, tone: "paper", ...copy.human },
  ] as const
  const [before, after] = copy.contact.split("{email}")

  return (
    <div className="slide slide--stack slide--emails">
      <SlideHeading number={number} kicker={copy.kicker} headline={copy.headline} accent={copy.accent} />
      <ul className="mail-cards">
        {cards.map((card, index) => {
          const Icon = card.icon
          return (
            <li key={card.key} className="mail-card" data-tone={card.tone} data-reveal style={{ "--i": 3 + index } as CSSProperties}>
              <p className="mail-card__who">
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
                {card.who}
              </p>
              <div className="mail-card__mailbox">
                <MailboxAddress address={card.address} className="mail-card__address" label={interpolate(copy.write, { address: card.address })}>
                  <Mail className="mail-card__envelope" size={22} strokeWidth={1.6} aria-hidden="true" />
                  <span>
                    {card.address.split("@")[0]}
                    <span className="mail-card__domain">@{card.address.split("@")[1]}</span>
                  </span>
                </MailboxAddress>
              </div>
              <p className="mail-card__text">{card.text}</p>
              <span className="mail-card__route" aria-hidden="true" />
            </li>
          )
        })}
      </ul>
      <p className="mail-contact" data-reveal style={{ "--i": 5 } as CSSProperties}>
        {before}
        <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
        {after}
      </p>
    </div>
  )
}
