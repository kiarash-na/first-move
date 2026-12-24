# Texts for the move to Cloudflare: today and new

Not switched on. `{{hosting.name}}` reads "Vercel Inc." today and "Cloudflare, Inc." after the switch, everywhere it stands; the change in `lib/legal/operator.ts` does that. What starts with `OWNER:` is a gap: the owner's answer goes into the `.json` file next to this page, which is made from it.

## lib/legal/operator.ts

| Line | Today | New |
|---|---|---|
| 58 | { name: "Vercel Inc.", country: "USA", url: "https://vercel.com" } | { name: "Cloudflare, Inc.", country: "USA", url: "https://www.cloudflare.com" } |

## dictionaries/en/privacy.json

| Line | Today | New |
|---|---|---|
| 8 | "updated": "2026-10-25" | "updated": "(day of the switch)" |
| 9 | "version": "1.4" | "version": "1.5" |
| 76 | (nothing) | For that, we forward each message to the operator's own mailbox at another e-mail provider. |
| 82 | After that, a decision model (Jev by TypeSafe AI, through Vercel's AI Gateway, with zero data retention requested) checks each message for relevance and misuse, and Claude Haiku by Anthropic, likewise through the Gateway, reads your message and any attached files to answer from our public docs and to fill in project values. | After that, a decision model (Jev by TypeSafe AI, through the AI Gateway of {{hosting.name}}, with zero data retention requested) checks each message for relevance and misuse, and Claude Haiku by Anthropic, likewise through the Gateway, reads your message and any attached files to answer from our public docs and to fill in project values. |
| 151 | {{hosting.name}}, functions, workflows and AI Gateway · Runs the AI mailbox: receives the e-mail events, processes them and passes the model requests on ([E-mail](#email)) · {{hosting.country}}; EU-U.S. Data Privacy Framework, adequacy decision of 10 July 2023 (Art. 45 GDPR) | {{hosting.name}}, functions, workflows, database and AI Gateway · Runs the AI mailbox: receives the e-mail events, processes them, passes the model requests on and stores the records: hashed sender ids, the encrypted conversation, confirmations, warnings and blocks ([E-mail](#email)) · {{hosting.country}}; the records are stored in the EU, while processing can also take place outside it; EU-U.S. Data Privacy Framework, adequacy decision of 10 July 2023 (Art. 45 GDPR) |
| 152 | TypeSafe AI, decision model Jev · Checks each message to {{operator.emailAgent}} for relevance and misuse · USA; through Vercel's AI Gateway, with zero data retention requested; a transfer takes place only with a safeguard under Art. 44 to 46 GDPR | TypeSafe AI, decision model Jev · Checks each message to {{operator.emailAgent}} for relevance and misuse · USA; through the AI Gateway of {{hosting.name}}, with zero data retention requested; a transfer takes place only with a safeguard under Art. 44 to 46 GDPR |
| 153 | Anthropic PBC, Claude Haiku · Reads messages and attached files sent to {{operator.emailAgent}}, to answer from the public docs and fill in project values · USA; requested through Vercel's AI Gateway; a transfer takes place only with a safeguard under Art. 44 to 46 GDPR | Anthropic PBC, Claude Haiku · Reads messages and attached files sent to {{operator.emailAgent}}, to answer from the public docs and fill in project values · USA; requested through the AI Gateway of {{hosting.name}}; a transfer takes place only with a safeguard under Art. 44 to 46 GDPR |
| 154 | Upstash, Inc., Upstash Redis · Stores the records of the AI mailbox: hashed sender ids, the encrypted conversation, confirmations, warnings and blocks · Database in the EU; US company; a transfer takes place only with a safeguard under Art. 44 to 46 GDPR | OWNER: name of the mailbox provider, e-mail · Receives the messages to {{operator.emailHuman}} that we forward to the operator's own mailbox ([E-mail](#email)) · OWNER: country and safeguard |
| 170 | (nothing) | Backup copies of the database are kept for up to 30 more days, and technical logs, which hold only codes and shortened ids, for up to 7 days. |

## dictionaries/en/ai.json

| Line | Today | New |
|---|---|---|
| 8 | "updated": "2026-10-25" | "updated": "(day of the switch)" |
| 9 | "version": "1.3" | "version": "1.4" |
| 177 | - To prepare a reply, the AI service providers named in the [Privacy Policy](/privacy#email) process your message and its attachments, in addition to our e-mail provider {{mail.name}}: a decision model (Jev by TypeSafe AI) checks relevance and misuse, and Claude Haiku by Anthropic, through Vercel's AI Gateway, writes the answer. | - To prepare a reply, the AI service providers named in the [Privacy Policy](/privacy#email) process your message and its attachments, in addition to our e-mail provider {{mail.name}}: a decision model (Jev by TypeSafe AI) checks relevance and misuse, and Claude Haiku by Anthropic, through the AI Gateway of {{hosting.name}}, writes the answer. |

## dictionaries/en/cookies.json

| Line | Today | New |
|---|---|---|
| 8 | "updated": "2026-10-25" | "updated": "(day of the switch)" |
| 9 | "version": "1.4" | "version": "1.5" |
| 37 | (nothing) | `first-move:reloaded` · sessionStorage · When a page last reloaded itself because one of its files was missing after an update of the site, so that it does so only once. · Until the tab closes |

## dictionaries/en/mail.json

| Line | Today | New |
|---|---|---|
| 202 | "zip-bomb": "the file is too large when unpacked" | "zip-bomb": "the file holds more than the assistant can read; please send a smaller file, or the main points as text" |

## dictionaries/de/privacy.json

| Line | Today | New |
|---|---|---|
| 8 | "updated": "2026-10-25" | "updated": "(day of the switch)" |
| 9 | "version": "1.4" | "version": "1.5" |
| 76 | (nothing) | Dafür leiten wir jede Nachricht an das eigene Postfach des Betreibers bei einem anderen E-Mail-Anbieter weiter. |
| 82 | Danach prüft ein Entscheidungsmodell (Jev von TypeSafe AI, über das AI Gateway von Vercel, mit angeforderter Zero Data Retention) jede Nachricht auf Themenbezug und Missbrauch, und Claude Haiku von Anthropic, ebenfalls über das Gateway abgerufen, Ihre Nachricht und angehängte Dateien liest, um aus unserer öffentlichen Dokumentation zu antworten und Projektwerte einzutragen. | Danach prüft ein Entscheidungsmodell (Jev von TypeSafe AI, über das AI Gateway von {{hosting.name}}, mit angeforderter Zero Data Retention) jede Nachricht auf Themenbezug und Missbrauch, und Claude Haiku von Anthropic, ebenfalls über das Gateway abgerufen, liest Ihre Nachricht und angehängte Dateien, um aus unserer öffentlichen Dokumentation zu antworten und Projektwerte einzutragen. |
| 151 | {{hosting.name}}, Functions, Workflows und AI Gateway · Betreibt das KI-Postfach: empfängt die E-Mail-Ereignisse, verarbeitet sie und leitet die Modellanfragen weiter ([E-Mail](#email)) · {{hosting.country}}; EU-US-Datenschutzrahmen, Angemessenheitsbeschluss vom 10. | {{hosting.name}}, Functions, Workflows, Datenbank und AI Gateway · Betreibt das KI-Postfach: empfängt die E-Mail-Ereignisse, verarbeitet sie, leitet die Modellanfragen weiter und speichert die Einträge: gehashte Absenderkennungen, die verschlüsselte Unterhaltung, Bestätigungen, Hinweise und Sperren ([E-Mail](#email)) · {{hosting.country}}; die Einträge werden in der EU gespeichert, die Verarbeitung kann auch außerhalb der EU stattfinden; EU-US-Datenschutzrahmen, Angemessenheitsbeschluss vom 10. |
| 152 | TypeSafe AI, Entscheidungsmodell Jev · Prüft jede Nachricht an {{operator.emailAgent}} auf Themenbezug und Missbrauch · USA; über das AI Gateway von Vercel, mit angeforderter Zero Data Retention; eine Übermittlung erfolgt nur mit einer Garantie nach Art. 44 bis 46 DSGVO | TypeSafe AI, Entscheidungsmodell Jev · Prüft jede Nachricht an {{operator.emailAgent}} auf Themenbezug und Missbrauch · USA; über das AI Gateway von {{hosting.name}}, mit angeforderter Zero Data Retention; eine Übermittlung erfolgt nur mit einer Garantie nach Art. 44 bis 46 DSGVO |
| 153 | Anthropic PBC, Claude Haiku · Liest Nachrichten und angehängte Dateien an {{operator.emailAgent}}, um aus der öffentlichen Dokumentation zu antworten und Projektwerte einzutragen · USA; abgerufen über das Vercel AI Gateway; eine Übermittlung erfolgt nur mit einer Garantie nach Art. 44 bis 46 DSGVO | Anthropic PBC, Claude Haiku · Liest Nachrichten und angehängte Dateien an {{operator.emailAgent}}, um aus der öffentlichen Dokumentation zu antworten und Projektwerte einzutragen · USA; abgerufen über das AI Gateway von {{hosting.name}}; eine Übermittlung erfolgt nur mit einer Garantie nach Art. 44 bis 46 DSGVO |
| 154 | Upstash, Inc., Upstash Redis · Speichert die Einträge des KI-Postfachs: gehashte Absenderkennungen, die verschlüsselte Unterhaltung, Bestätigungen, Hinweise und Sperren · Datenbank in der EU; Unternehmen in den USA; eine Übermittlung erfolgt nur mit einer Garantie nach Art. 44 bis 46 DSGVO | OWNER: Name des Postfach-Anbieters, E-Mail · Empfängt die Nachrichten an {{operator.emailHuman}}, die wir an das eigene Postfach des Betreibers weiterleiten ([E-Mail](#email)) · OWNER: Land und Garantie |
| 170 | (nothing) | Sicherungskopien der Datenbank bleiben bis zu 30 weitere Tage erhalten, technische Protokolle, die nur Codes und gekürzte Kennungen enthalten, bis zu 7 Tage. |

## dictionaries/de/ai.json

| Line | Today | New |
|---|---|---|
| 8 | "updated": "2026-10-25" | "updated": "(day of the switch)" |
| 9 | "version": "1.3" | "version": "1.4" |
| 177 | Ein Entscheidungsmodell (Jev von TypeSafe AI) prüft Themenbezug und Missbrauch, und Claude Haiku von Anthropic, über das Vercel AI Gateway abgerufen, verfasst die Antwort. | Ein Entscheidungsmodell (Jev von TypeSafe AI) prüft Themenbezug und Missbrauch, und Claude Haiku von Anthropic, über das AI Gateway von {{hosting.name}} abgerufen, verfasst die Antwort. |

## dictionaries/de/cookies.json

| Line | Today | New |
|---|---|---|
| 8 | "updated": "2026-10-25" | "updated": "(day of the switch)" |
| 9 | "version": "1.4" | "version": "1.5" |
| 37 | (nothing) | `first-move:reloaded` · sessionStorage · Wann sich eine Seite zuletzt selbst neu geladen hat, weil nach einem Update der Website eine ihrer Dateien fehlte, damit das nur einmal geschieht. · Bis der Tab geschlossen wird |

## dictionaries/de/mail.json

| Line | Today | New |
|---|---|---|
| 202 | "zip-bomb": "die Datei ist entpackt zu groß" | "zip-bomb": "die Datei enthält mehr, als der Assistent lesen kann; bitte senden Sie eine kleinere Datei oder das Wichtigste als Text" |

## content/docs/en/email-agent.mdx

| Line | Today | New |
|---|---|---|
| 81 | Resend for email, Vercel for the functions, the workflows and the AI Gateway, TypeSafe AI for Jev, a decision model that checks each email for relevance and misuse, Anthropic for Claude Haiku, which reads the email and writes the answer, and Upstash for the encrypted records. | Resend for email, Cloudflare for the functions, the workflows, the encrypted records and the AI Gateway, TypeSafe AI for Jev, a decision model that checks each email for relevance and misuse, and Anthropic for Claude Haiku, which reads the email and writes the answer. |

## content/docs/de/email-agent.mdx

| Line | Today | New |
|---|---|---|
| 81 | Resend für E-Mails, Vercel für die Funktionen, die Workflows und das AI Gateway, TypeSafe AI für Jev, ein Entscheidungsmodell, das jede E-Mail auf Themenbezug und Missbrauch prüft, Anthropic für Claude Haiku, das die E-Mail liest und die Antwort schreibt, und Upstash für die verschlüsselten Einträge. | Resend für E-Mails, Cloudflare für die Funktionen, die Workflows, die verschlüsselten Einträge und das AI Gateway, TypeSafe AI für Jev, ein Entscheidungsmodell, das jede E-Mail auf Themenbezug und Missbrauch prüft, und Anthropic für Claude Haiku, das die E-Mail liest und die Antwort schreibt. |
