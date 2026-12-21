import crypto from 'node:crypto';
import {
  extractBearerToken,
  getBookings,
  saveBookings,
  verifyToken,
} from '../server/store.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!body?.name || !body?.phone) {
        return res.status(400).json({ error: 'Name and phone number are required.' });
      }
      const bookings = await getBookings();
      const newBooking = {
        id: `bk-${crypto.randomBytes(4).toString('hex')}`,
        name: String(body.name).trim(),
        phone: String(body.phone).trim(),
        email: String(body.email || '').trim(),
        serviceType: String(body.serviceType || 'Reel Shoots & Cinematic Videos').trim(),
        eventDate: String(body.eventDate || '').trim(),
        location: String(body.location || 'Hyderabad').trim(),
        budget: String(body.budget || 'Flexible').trim(),
        storyBrief: String(body.storyBrief || '').trim(),
        status: 'new',
        notes: '',
        createdAt: new Date().toISOString(),
      };
      const updated = [newBooking, ...bookings];
      await saveBookings(updated);
      return res.status(201).json({ booking: newBooking });
    }

    // All other operations require admin authentication
    const token = extractBearerToken(req);
    if (!verifyToken(token)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (req.method === 'GET') {
      const bookings = await getBookings();
      return res.status(200).json({ bookings });
    }

    if (req.method === 'PATCH') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const { id, status, notes } = body || {};
      if (!id) return res.status(400).json({ error: 'Booking id required' });
      const bookings = await getBookings();
      const updated = bookings.map((b) =>
        b.id === id
          ? {
              ...b,
              ...(status ? { status } : {}),
              ...(typeof notes === 'string' ? { notes } : {}),
            }
          : b
      );
      await saveBookings(updated);
      return res.status(200).json({ bookings: updated });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id || (typeof req.body === 'string' ? JSON.parse(req.body)?.id : req.body?.id);
      if (!id) return res.status(400).json({ error: 'Booking id required' });
      const bookings = await getBookings();
      const updated = bookings.filter((b) => b.id !== id);
      await saveBookings(updated);
      return res.status(200).json({ bookings: updated });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API /api/bookings error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
