import {
  extractBearerToken,
  getAdminPasswordHash,
  getStorageMode,
  hashPassword,
  setAdminPasswordHash,
  signToken,
  verifyToken,
} from '../server/store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const token = extractBearerToken(req);
      return res.status(200).json({
        authenticated: verifyToken(token),
        storageMode: getStorageMode(),
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const action = body?.action || 'login';

      if (action === 'login') {
        const currentHash = await getAdminPasswordHash();
        const attemptHash = hashPassword(String(body?.password || ''));
        if (attemptHash !== currentHash) {
          return res.status(401).json({ error: 'Incorrect studio access passcode.' });
        }
        const token = signToken({ role: 'admin' });
        return res.status(200).json({ token, storageMode: getStorageMode() });
      }

      if (action === 'change-password') {
        const token = extractBearerToken(req);
        if (!verifyToken(token)) {
          return res.status(401).json({ error: 'Unauthorized' });
        }
        const newPassword = String(body?.newPassword || '').trim();
        if (newPassword.length < 4) {
          return res.status(400).json({ error: 'New passcode must be at least 4 characters.' });
        }
        await setAdminPasswordHash(hashPassword(newPassword));
        return res.status(200).json({ ok: true });
      }
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API /api/auth error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
