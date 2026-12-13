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
  if (!token) return null;

  // Demo mode token format: demo:<email>|<name>
  const allowDemo =
    process.env.ALLOW_DEMO_AUTH !== 'false' &&
    (!process.env.GOOGLE_CLIENT_ID || token.startsWith('demo:'));

  if (token.startsWith('demo:')) {
    if (!allowDemo) {
      throw new Error('Mod Demo dilumpuhkan apabila Google OAuth aktif.');
    }
    const raw = token.slice(5);
    const [emailPart, namePart] = raw.split('|');
    const email = (emailPart || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return null;
    }
    return {
      email,
      name: (namePart || email.split('@')[0]).trim(),
      picture: '',
      isDemo: true,
    };
  }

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
