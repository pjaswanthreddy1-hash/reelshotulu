import { extractBearerToken, verifyToken } from '../server/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const token = extractBearerToken(req);
  if (!verifyToken(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  // On Vercel serverless, direct disk uploads are ephemeral; return clean guidance
  // Client automatically falls back to compressed Data URL for thumbnails or external URLs for videos.
  return res.status(422).json({
    error: 'Serverless mode: use embedded thumbnail upload or paste a direct video / Instagram / YouTube Reel URL.',
    serverless: true,
  });
}
