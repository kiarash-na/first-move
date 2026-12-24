import { createFileRoute } from "@tanstack/react-router"

import MailConfirmPage, * as page from "@/app/[lang]/(docs)/mail/confirm/page"
import { pageView } from "@/components/page-outlet/page-data"
import { loadPage } from "@/lib/navigation/load-page"

export const Route = createFileRoute("/$lang/_docs/mail/confirm")({
  loader: ({ params }) => loadPage(page, { params }),
  component: pageView(MailConfirmPage),
})
