// Stands in for the login of Cloudflare Access: `/cdn-cgi/access/certs` answers its public key,
// `/token` a login for the outbox page. Started by playwright.config.ts with a port and an audience.
import { createServer } from "node:http"
import { exportJWK, generateKeyPair, SignJWT } from "jose"

const [port, audience] = process.argv.slice(2)
const { publicKey, privateKey } = await generateKeyPair("RS256")
const certs = JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), kid: "e2e", alg: "RS256", use: "sig" }] })
const token = () => new SignJWT({}).setProtectedHeader({ alg: "RS256", kid: "e2e" }).setIssuer(`http://localhost:${port}`).setAudience(audience).setIssuedAt().setExpirationTime("1h").sign(privateKey)

createServer(async (request, response) => {
  if (request.url === "/cdn-cgi/access/certs") response.setHeader("content-type", "application/json").end(certs)
  else if (request.url === "/token") response.end(await token())
  else response.writeHead(404).end()
}).listen(Number(port))
