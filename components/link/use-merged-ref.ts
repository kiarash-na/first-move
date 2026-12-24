import { useCallback, type Ref, type RefCallback } from "react"

function assign<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (typeof ref === "function") ref(value)
  else if (ref) ref.current = value
}

/** One ref callback for the link's own ref and the caller's. */
export function useMergedRef<T>(own: Ref<T>, given: Ref<T> | undefined): RefCallback<T> {
  return useCallback(
    (value: T | null) => {
      assign(own, value)
      assign(given, value)
    },
    [own, given],
  )
}
