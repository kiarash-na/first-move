import type { AnyRouter } from "@tanstack/react-router"

/** A live region at the end of the page, for screen readers only. */
function addRegion(): HTMLElement {
  const region = document.createElement("p")
  region.setAttribute("role", "alert")
  region.setAttribute("aria-live", "assertive")
  region.className = "sr-only"
  region.dataset.slot = "page-announcer"
  return document.body.appendChild(region)
}

/** Says the title of the page after a page swap, as the browser does after a full load. */
export function announcePages(router: AnyRouter): void {
  let region: HTMLElement | undefined
  router.subscribe("onRendered", ({ fromLocation, pathChanged }) => {
    if (!fromLocation || !pathChanged) return
    if (!region?.isConnected) region = addRegion()
    region.textContent = document.title
  })
}
