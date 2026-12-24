/**
 * Does this build have the mailboxes agent@ and human@? `config/target.ts` decides, and the build
 * writes its answer in here. While they are inactive, both addresses show their state
 * (`components/mailbox/`) and nothing links to them.
 */
export const MAILBOX_ON = process.env.MAILBOX === "on"
