import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defaultBookings, defaultSiteData } from './defaultData.js';

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const SITE_FILE = path.join(DATA_DIR, 'site-data.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');

// Tier 1: GitHub Repository Persistence (via GITHUB_TOKEN)
const GITHUB_TOKEN = (process.env.GITHUB_TOKEN || '').trim();
const GITHUB_REPO = (process.env.GITHUB_REPO || 'pjaswanthreddy1-hash/reelshotulu').trim();
const GITHUB_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();
const HAS_GITHUB = Boolean(GITHUB_TOKEN && GITHUB_REPO.includes('/'));

// Tier 2: Optional Upstash Redis / Vercel KV
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const HAS_KV = Boolean(KV_URL && KV_TOKEN);

const AUTH_SECRET = process.env.AUTH_SECRET || 'reelshotulu-hyderabad-cinema-secret-key-2026';
const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || 'reelshotulu2026';

// Warm in-memory fallback (for zero-config Vercel previews before GITHUB_TOKEN is added)
const memoryStore = {
  site: structuredClone(defaultSiteData),
  bookings: structuredClone(defaultBookings),
  passwordHash: hashPassword(DEFAULT_PASSWORD),
};

export function getStorageMode() {
  if (HAS_GITHUB) return 'github';
  if (HAS_KV) return 'vercel-kv';
  if (!IS_VERCEL) return 'local-file';
  return 'memory-preview';
}

export function hashPassword(password) {
  return crypto.createHash('sha256').update(`rs::${password}`).digest('hex');
}

export function signToken(payload = {}) {
  const data = Buffer.from(
    JSON.stringify({
      ...payload,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  if (sig !== expected) return false;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    return parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function extractBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return '';
}

// ==================== GITHUB CONTENTS API ADAPTER ====================
function githubHeaders() {
  return {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
    'User-Agent': 'reelshotulu-studio-cms',
  };
}

async function githubGetFile(repoPath) {
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${repoPath}?ref=${encodeURIComponent(
    GITHUB_BRANCH
  )}`;
  const res = await fetch(url, { headers: githubHeaders(), cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`GitHub read failed (${res.status}): ${txt.slice(0, 160)}`);
  }
  const json = await res.json();
  const decoded = Buffer.from(String(json.content || '').replace(/\n/g, ''), 'base64').toString('utf8');
  return { sha: json.sha, content: decoded };
}

async function githubPutFile(repoPath, contentBufferOrString, commitMessage) {
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${repoPath}`;
  let existingSha;
  try {
    const existing = await githubGetFile(repoPath);
    existingSha = existing?.sha;
  } catch {
    existingSha = undefined;
  }

  const base64Content = Buffer.isBuffer(contentBufferOrString)
    ? contentBufferOrString.toString('base64')
    : Buffer.from(contentBufferOrString, 'utf8').toString('base64');

  const body = {
    message: `${commitMessage} [skip ci]`,
    content: base64Content,
    branch: GITHUB_BRANCH,
    ...(existingSha ? { sha: existingSha } : {}),
  };

  const res = await fetch(url, {
    method: 'PUT',
    headers: githubHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`GitHub save failed (${res.status}): ${txt.slice(0, 180)}`);
  }
  return res.json();
}

export async function uploadMediaToGithub(filename, base64Data) {
  if (!HAS_GITHUB) {
    throw new Error('GITHUB_TOKEN is not configured.');
  }
  const safeName = `${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const repoPath = `cms-media/${safeName}`;
  const buffer = Buffer.from(base64Data, 'base64');
  await githubPutFile(repoPath, buffer, `cms: upload media ${safeName}`);
  return `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_BRANCH}/${repoPath}`;
}

async function githubReadJson(repoPath, fallback) {
  const file = await githubGetFile(repoPath);
  if (!file) return structuredClone(fallback);
  try {
    return JSON.parse(file.content);
  } catch {
    return structuredClone(fallback);
  }
}

async function githubWriteJson(repoPath, value, message) {
  await githubPutFile(repoPath, JSON.stringify(value, null, 2), message);
  return value;
}

// ==================== UPSTASH / VERCEL KV ADAPTER ====================
async function kvRequest(command, ...args) {
  const res = await fetch(KV_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([command, ...args]),
  });
  if (!res.ok) {
    throw new Error(`KV error ${res.status}`);
  }
  const json = await res.json();
  return json.result;
}

// ==================== LOCAL DISK ADAPTER ====================
function ensureLocalDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLocalJson(filePath, fallback) {
  ensureLocalDir();
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf8');
    return structuredClone(fallback);
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return structuredClone(fallback);
  }
}

function writeLocalJson(filePath, value) {
  ensureLocalDir();
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2), 'utf8');
}

// ==================== UNIFIED PUBLIC STORE API ====================
export async function getSiteData() {
  if (HAS_GITHUB) {
    try {
      return await githubReadJson('cms-data/site-data.json', defaultSiteData);
    } catch (err) {
      console.error('GitHub getSiteData fallback:', err);
      return structuredClone(memoryStore.site);
    }
  }
  if (HAS_KV) {
    try {
      const raw = await kvRequest('GET', 'reelshotulu:site');
      if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw;
      await kvRequest('SET', 'reelshotulu:site', JSON.stringify(defaultSiteData));
      return structuredClone(defaultSiteData);
    } catch (err) {
      console.error('KV getSiteData fallback:', err);
      return structuredClone(memoryStore.site);
    }
  }
  if (!IS_VERCEL) {
    return readLocalJson(SITE_FILE, defaultSiteData);
  }
  return structuredClone(memoryStore.site);
}

export async function saveSiteData(newData) {
  const next = {
    ...newData,
    updatedAt: new Date().toISOString(),
  };
  if (HAS_GITHUB) {
    await githubWriteJson('cms-data/site-data.json', next, 'cms: publish site updates');
    memoryStore.site = next;
    return next;
  }
  if (HAS_KV) {
    await kvRequest('SET', 'reelshotulu:site', JSON.stringify(next));
    return next;
  }
  if (!IS_VERCEL) {
    writeLocalJson(SITE_FILE, next);
    return next;
  }
  memoryStore.site = next;
  return next;
}

export async function resetSiteData() {
  const fresh = {
    ...structuredClone(defaultSiteData),
    updatedAt: new Date().toISOString(),
  };
  return saveSiteData(fresh);
}

export async function getBookings() {
  if (HAS_GITHUB) {
    try {
      return await githubReadJson('cms-data/bookings.json', defaultBookings);
    } catch (err) {
      console.error('GitHub getBookings fallback:', err);
      return structuredClone(memoryStore.bookings);
    }
  }
  if (HAS_KV) {
    try {
      const raw = await kvRequest('GET', 'reelshotulu:bookings');
      if (raw) return typeof raw === 'string' ? JSON.parse(raw) : raw;
      await kvRequest('SET', 'reelshotulu:bookings', JSON.stringify(defaultBookings));
      return structuredClone(defaultBookings);
    } catch (err) {
      console.error('KV getBookings fallback:', err);
      return structuredClone(memoryStore.bookings);
    }
  }
  if (!IS_VERCEL) {
    return readLocalJson(BOOKINGS_FILE, defaultBookings);
  }
  return structuredClone(memoryStore.bookings);
}

export async function saveBookings(bookings) {
  if (HAS_GITHUB) {
    await githubWriteJson('cms-data/bookings.json', bookings, 'cms: update bookings inbox');
    memoryStore.bookings = bookings;
    return bookings;
  }
  if (HAS_KV) {
    await kvRequest('SET', 'reelshotulu:bookings', JSON.stringify(bookings));
    return bookings;
  }
  if (!IS_VERCEL) {
    writeLocalJson(BOOKINGS_FILE, bookings);
    return bookings;
  }
  memoryStore.bookings = bookings;
  return bookings;
}

export async function getAdminPasswordHash() {
  if (HAS_GITHUB) {
    try {
      const auth = await githubReadJson('cms-data/auth.json', null);
      if (auth?.passwordHash) return auth.passwordHash;
    } catch {
      // fall through to default env password
    }
    return hashPassword(DEFAULT_PASSWORD);
  }
  if (HAS_KV) {
    try {
      const raw = await kvRequest('GET', 'reelshotulu:auth_hash');
      if (raw) return raw;
    } catch {
      // fall through
    }
    return hashPassword(DEFAULT_PASSWORD);
  }
  if (!IS_VERCEL) {
    const auth = readLocalJson(AUTH_FILE, { passwordHash: hashPassword(DEFAULT_PASSWORD) });
    return auth.passwordHash || hashPassword(DEFAULT_PASSWORD);
  }
  return memoryStore.passwordHash;
}

export async function setAdminPasswordHash(newHash) {
  if (HAS_GITHUB) {
    await githubWriteJson(
      'cms-data/auth.json',
      { passwordHash: newHash, updatedAt: new Date().toISOString() },
      'cms: update studio passcode'
    );
    memoryStore.passwordHash = newHash;
    return;
  }
  if (HAS_KV) {
    await kvRequest('SET', 'reelshotulu:auth_hash', newHash);
    return;
  }
  if (!IS_VERCEL) {
    writeLocalJson(AUTH_FILE, { passwordHash: newHash, updatedAt: new Date().toISOString() });
    return;
  }
  memoryStore.passwordHash = newHash;
}
