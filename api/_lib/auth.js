import crypto from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';

const oauthClient = new OAuth2Client();
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

function getSigningSecret() {
  const raw =
    process.env.SESSION_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.GOOGLE_PRIVATE_KEY ||
    'akademi-kimia-local-dev-secret';
  return crypto.createHash('sha256').update(raw).digest();
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function extractBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

export function issueAppSessionToken(user) {
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + SESSION_TTL_SECONDS;
  const payload = {
    email: user.email.toLowerCase(),
    name: user.name || user.email.split('@')[0],
    picture: user.picture || '',
    iat: nowSec,
    exp,
  };
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
  return {
    token: `ak1.${payloadB64}.${sig}`,
    expiresAt: exp * 1000,
    user: {
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      isDemo: false,
    },
  };
}

function verifyAppSessionToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'ak1') {
    const err = new Error('Sesi log masuk tidak sah. Sila log masuk semula.');
    err.statusCode = 401;
    throw err;
  }
  const [, payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    const err = new Error('Sesi log masuk tidak sah. Sila log masuk semula.');
    err.statusCode = 401;
    throw err;
  }

  const payload = JSON.parse(base64UrlDecode(payloadB64));
  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload?.email || !payload?.exp || payload.exp < nowSec) {
    const err = new Error('Sesi log masuk telah tamat tempoh. Sila log masuk semula.');
    err.statusCode = 401;
    throw err;
  }

  return {
    email: String(payload.email).toLowerCase(),
    name: payload.name || String(payload.email).split('@')[0],
    picture: payload.picture || '',
    isDemo: false,
  };
}

export async function verifyGoogleIdToken(idToken) {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('GOOGLE_CLIENT_ID tidak ditetapkan untuk pengesahan token Google.');
  }

  try {
    const ticket = await oauthClient.verifyIdToken({
      idToken,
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
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const authErr = new Error(
      msg.toLowerCase().includes('too late') || msg.toLowerCase().includes('expired')
        ? 'Sesi log masuk Google anda telah tamat tempoh. Sila klik Log Masuk Google semula.'
        : 'Pengesahan akaun Google gagal. Sila log masuk semula.',
    );
    authErr.statusCode = 401;
    throw authErr;
  }
}

export async function verifyUserFromRequest(req) {
  const token = extractBearerToken(req);
  if (!token || token.startsWith('demo:')) return null;

  if (token.startsWith('ak1.')) {
    return verifyAppSessionToken(token);
  }

  return verifyGoogleIdToken(token);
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
