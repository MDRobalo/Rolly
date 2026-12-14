import { OAuth2Client } from "google-auth-library";

// Controleert een Google ID-token (handtekening, uitgever, vervaltijd en doelgroep = ons Client ID).
export function makeGoogleVerifier(clientId) {
  const client = new OAuth2Client(clientId);
  return async function verify(credential) {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const p = ticket.getPayload();
    if (!p || !p.sub || !p.email) throw new Error("Onvolledig token");
    if (p.email_verified === false) throw new Error("E-mailadres niet geverifieerd");
    return { sub: p.sub, email: p.email, name: p.name || "" };
  };
}
