export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Room between the tag and its bubble, and between the bubble and the edge of the window. */
const GAP = 8
const EDGE = 12

/**
 * Where a tag's bubble stands in the window: below the tag and in line with it, moved inwards at
 * the right edge, and above the tag when there is no room below.
 */
export function placeBubble(tag: Box, bubble: Pick<Box, "width" | "height">, view: Pick<Box, "width" | "height">): Pick<Box, "left" | "top"> {
  const left = Math.max(EDGE, Math.min(tag.left, view.width - bubble.width - EDGE))
  const below = tag.top + tag.height + GAP
  const above = tag.top - GAP - bubble.height
  const fitsBelow = below + bubble.height <= view.height - EDGE
  return { left, top: fitsBelow || above < EDGE ? below : above }
}
