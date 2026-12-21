import {
  extractBearerToken,
  getSiteData,
  getStorageMode,
  resetSiteData,
  saveSiteData,
  verifyToken,
} from '../server/store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const site = await getSiteData();
      return res.status(200).json({
        site,
        meta: { storageMode: getStorageMode() },
      });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const token = extractBearerToken(req);
      if (!verifyToken(token)) {
        return res.status(401).json({ error: 'Unauthorized — please log in to Studio Admin.' });
      }
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (body?.action === 'reset') {
        const site = await resetSiteData();
        return res.status(200).json({ site, meta: { storageMode: getStorageMode() } });
      }
      const nextSite = body?.site || body;
      const saved = await saveSiteData(nextSite);
      return res.status(200).json({ site: saved, meta: { storageMode: getStorageMode() } });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API /api/site error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
