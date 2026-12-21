import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import siteHandler from '../api/site.js';
import bookingsHandler from '../api/bookings.js';
import authHandler from '../api/auth.js';
import { extractBearerToken, verifyToken } from './store.js';

const app = express();
const PORT = process.env.PORT || 4000;

const UPLOADS_DIR = path.resolve(process.cwd(), 'server', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 120 * 1024 * 1024 }, // up to 120MB for local reel videos
});

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.all('/api/site', (req, res) => siteHandler(req, res));
app.all('/api/bookings', (req, res) => bookingsHandler(req, res));
app.all('/api/auth', (req, res) => authHandler(req, res));

// Local media upload endpoint (for local studio server usage)
app.post('/api/upload', upload.single('file'), (req, res) => {
  const token = extractBearerToken(req);
  if (!verifyToken(token)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  return res.status(200).json({
    url: `/uploads/${req.file.filename}`,
    originalName: req.file.originalname,
    size: req.file.size,
  });
});

// Serve built production frontend if dist exists
const DIST_DIR = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`⚡ Reelshotulu Studio API running on http://localhost:${PORT}`);
});
