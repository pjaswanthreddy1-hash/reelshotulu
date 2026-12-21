import type { BookingInquiry, SiteData } from '../types';

const TOKEN_KEY = 'reelshotulu_admin_token';
const LOCAL_SITE_CACHE_KEY = 'reelshotulu_site_preview_v1';

export type StorageMode = 'vercel-kv' | 'local-file' | 'memory-preview' | 'offline-cache';

export function getStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function fetchSiteData(): Promise<{ site: SiteData; storageMode: StorageMode }> {
  try {
    const res = await fetch('/api/site', { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to load site data');
    const json = await res.json();
    const storageMode: StorageMode = json?.meta?.storageMode || 'local-file';
    // In memory-preview mode (Vercel before KV is connected), prefer fresher localStorage cache if user edited in this browser
    if (storageMode === 'memory-preview') {
      try {
        const cached = localStorage.getItem(LOCAL_SITE_CACHE_KEY);
        if (cached) {
          const parsed: SiteData = JSON.parse(cached);
          if (parsed?.updatedAt && (!json.site?.updatedAt || parsed.updatedAt >= json.site.updatedAt)) {
            return { site: parsed, storageMode };
          }
        }
      } catch {
        // ignore cache parse errors
      }
    }
    return { site: json.site, storageMode };
  } catch {
    const cached = localStorage.getItem(LOCAL_SITE_CACHE_KEY);
    if (cached) {
      return { site: JSON.parse(cached), storageMode: 'offline-cache' };
    }
    throw new Error('Could not reach Reelshotulu API');
  }
}

export async function saveSiteDataApi(site: SiteData): Promise<{ site: SiteData; storageMode: StorageMode }> {
  const token = getStoredToken();
  const res = await fetch('/api/site', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ site }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to save changes');
  }
  const json = await res.json();
  try {
    localStorage.setItem(LOCAL_SITE_CACHE_KEY, JSON.stringify(json.site));
  } catch {
    // ignore quota errors
  }
  return { site: json.site, storageMode: json?.meta?.storageMode || 'local-file' };
}

export async function resetSiteDataApi(): Promise<{ site: SiteData; storageMode: StorageMode }> {
  const token = getStoredToken();
  const res = await fetch('/api/site', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'reset' }),
  });
  if (!res.ok) throw new Error('Failed to reset site data');
  const json = await res.json();
  try {
    localStorage.removeItem(LOCAL_SITE_CACHE_KEY);
  } catch {
    // ignore
  }
  return { site: json.site, storageMode: json?.meta?.storageMode || 'local-file' };
}

export async function verifyAdminSession(): Promise<{ authenticated: boolean; storageMode: StorageMode }> {
  const token = getStoredToken();
  if (!token) return { authenticated: false, storageMode: 'local-file' };
  const res = await fetch('/api/auth', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { authenticated: false, storageMode: 'local-file' };
  return res.json();
}

export async function loginAdmin(password: string): Promise<{ token: string; storageMode: StorageMode }> {
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'login', password }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Login failed');
  setStoredToken(json.token);
  return json;
}

export async function changeAdminPassword(newPassword: string): Promise<void> {
  const token = getStoredToken();
  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action: 'change-password', newPassword }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Failed to update passcode');
}

export async function submitBooking(
  payload: Omit<BookingInquiry, 'id' | 'status' | 'notes' | 'createdAt'>
): Promise<BookingInquiry> {
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Could not submit booking');
  return json.booking;
}

export async function fetchBookings(): Promise<BookingInquiry[]> {
  const token = getStoredToken();
  const res = await fetch('/api/bookings', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to fetch bookings');
  const json = await res.json();
  return json.bookings || [];
}

export async function updateBookingApi(
  id: string,
  updates: { status?: BookingInquiry['status']; notes?: string }
): Promise<BookingInquiry[]> {
  const token = getStoredToken();
  const res = await fetch('/api/bookings', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ id, ...updates }),
  });
  if (!res.ok) throw new Error('Failed to update booking');
  const json = await res.json();
  return json.bookings || [];
}

export async function deleteBookingApi(id: string): Promise<BookingInquiry[]> {
  const token = getStoredToken();
  const res = await fetch(`/api/bookings?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to delete booking');
  const json = await res.json();
  return json.bookings || [];
}

/**
 * Uploads media to local Express server when available; if on Vercel serverless,
 * compresses image thumbnails cleanly to a Data URL so they still work in KV/preview!
 */
export async function uploadMediaFile(file: File): Promise<{ url: string; mode: 'server' | 'inline' }> {
  const token = getStoredToken();
  const form = new FormData();
  form.append('file', file);

  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (res.ok) {
      const json = await res.json();
      return { url: json.url, mode: 'server' };
    }
  } catch {
    // fall through to inline compression for images
  }

  if (file.type.startsWith('image/')) {
    const dataUrl = await compressImageToDataUrl(file, 900, 0.8);
    return { url: dataUrl, mode: 'inline' };
  }

  throw new Error(
    'Direct large video upload requires local server mode or a hosted link (Instagram Reel / YouTube / Cloudinary / Vercel Blob URL).'
  );
}

function compressImageToDataUrl(file: File, maxDim: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas error'));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    reader.readAsDataURL(file);
  });
}
