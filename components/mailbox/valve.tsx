/**
 * A ball valve in a pipe, seen from above; the frame of the tag is the pipe. The lever lies across
 * it, so the valve is closed and the water stands behind it. While the tag is open, the lever turns
 * a little and lets a trickle through (`mailbox.css`).
 */
export function Valve() {
  return (
    <svg className="valve" viewBox="0 0 48 22" width="48" height="22" aria-hidden="true">
      <path className="valve__water" d="M0 11H16" />
      <path className="valve__trickle" d="M32 11H48" />
      <path className="valve__flange" d="M16 0V22M32 0V22" />
      <circle className="valve__ball" cx="24" cy="11" r="5" />
      <path className="valve__lever" d="M24 2V20" />
    </svg>
  )
}
