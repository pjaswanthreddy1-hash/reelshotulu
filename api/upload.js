import {
  extractBearerToken,
  getStorageMode,
  uploadMediaToGithub,
  verifyToken,
} from '../server/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const token = extractBearerToken(req);
  if (!verifyToken(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // Support JSON base64 upload to GitHub repo (works on Vercel up to ~3.2MB file size)
    const contentType = String(req.headers['content-type'] || '');
    if (contentType.includes('application/json')) {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body?.filename || !body?.base64) {
        return res.status(400).json({ error: 'filename and base64 payload required' });
      }
      if (getStorageMode() !== 'github') {
        return res.status(422).json({
          error: 'Set GITHUB_TOKEN on Vercel to save uploaded files directly to your GitHub repository.',
          serverless: true,
        });
      }
      const url = await uploadMediaToGithub(String(body.filename), String(body.base64));
      return res.status(200).json({ url, mode: 'github' });
    }

    return res.status(422).json({
      error: 'Use JSON upload or paste a direct video / Instagram Reel URL.',
      serverless: true,
    });
  } catch (err) {
    console.error('API /api/upload error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Upload failed',
    });
  }
}
