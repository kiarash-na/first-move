import { useRouter as useTanStackRouter } from "@tanstack/react-router"
import { useMemo } from "react"

import { navigate } from "./navigate"

/** Moves to another page from code: `useRouter().push("/en/dashboard")`. */
export function useRouter(): { push: (href: string) => void } {
  const router = useTanStackRouter()
  return useMemo(() => ({ push: (href) => void navigate(router, href) }), [router])
}
