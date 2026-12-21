import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defaultBookings, defaultSiteData } from './defaultData.js';

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const SITE_FILE = path.join(DATA_DIR, 'site-data.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const HAS_KV = Boolean(KV_URL && KV_TOKEN);

const AUTH_SECRET = process.env.AUTH_SECRET || 'reelshotulu-hyderabad-cinema-secret-key-2026';
const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || 'reelshotulu2026';

// Warm in-memory fallback (for zero-config Vercel previews before KV is attached)
const memoryStore = {
  site: structuredClone(defaultSiteData),
  bookings: structuredClone(defaultBookings),
  passwordHash: hashPassword(DEFAULT_PASSWORD),
};

export function getStorageMode() {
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

export async function getSiteData() {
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
