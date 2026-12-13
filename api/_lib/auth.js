import { OAuth2Client } from 'google-auth-library';

const oauthClient = new OAuth2Client();

export function extractBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

export async function verifyUserFromRequest(req) {
  const token = extractBearerToken(req);
  if (!token || token.startsWith('demo:')) return null;

  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID tidak ditetapkan untuk pengesahan token Google.');
  }

  const ticket = await oauthClient.verifyIdToken({
    idToken: token,
    audience: clientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    return null;
  }

  return {
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture || '',
    isDemo: false,
  };
}

export function isAdminEmail(email, settings) {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const fromSettings = (settings?.Admin_Emails || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const fromEnv = (
    process.env.ADMIN_EMAILS ||
    'amierulhafreez@gmail.com,cikguhafreez@gmail.com,admin@cikguhafreez.my'
  )
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const allowed = new Set([...fromSettings, ...fromEnv]);
  return allowed.has(normalized);
}
