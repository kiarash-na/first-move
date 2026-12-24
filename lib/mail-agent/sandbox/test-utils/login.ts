import { exportJWK, generateKeyPair, SignJWT } from "jose"

export const ACCESS = { ACCESS_ISSUER: "https://team.example", ACCESS_AUDIENCE: "beta-application" }

/** The login for tests: `certs` is what the team's address answers, `token` signs a login like Access does. */
export async function testLogin() {
  const { publicKey, privateKey } = await generateKeyPair("RS256")
  const certs = { keys: [{ ...(await exportJWK(publicKey)), kid: "key-1", alg: "RS256", use: "sig" }] }
  const token = ({ audience = ACCESS.ACCESS_AUDIENCE, issuer = ACCESS.ACCESS_ISSUER, expires = "1h", key = privateKey } = {}) =>
    new SignJWT({ email: "maya@example.com" }).setProtectedHeader({ alg: "RS256", kid: "key-1" }).setAudience([audience]).setIssuer(issuer).setIssuedAt().setExpirationTime(expires).sign(key)
  return { certs, token }
}
