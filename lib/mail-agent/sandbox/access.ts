import "@tanstack/react-start/server-only"
import { createRemoteJWKSet, jwtVerify } from "jose"

/** Cloudflare Access: who issues the login tokens, and which application they are for. */
export interface AccessSettings {
  issuer: string
  audience: string
}

/** Null unless both settings are there; without them nobody gets in. */
export function accessSettings(env: Readonly<Record<string, unknown>>): AccessSettings | null {
  const { ACCESS_ISSUER: issuer, ACCESS_AUDIENCE: audience } = env
  return typeof issuer === "string" && typeof audience === "string" && issuer && audience ? { issuer, audience } : null
}

/**
 * Whether the request passed the login of this application: the token Access adds is checked here
 * too (signature, issuer, audience, expiry), so the page stays closed when the login in front of
 * it is ever missing.
 */
export async function passedAccess(request: Request, { issuer, audience }: AccessSettings): Promise<boolean> {
  const token = request.headers.get("Cf-Access-Jwt-Assertion")
  if (!token) return false
  try {
    await jwtVerify(token, createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer)), { issuer, audience, algorithms: ["RS256"] })
    return true
  } catch {
    return false
  }
}
