// Shared leaderboard for "Before the bell", deployed on Vercel.
//   GET  /api/scores?tag=normal            → { tag, list: [{ n, t, d, id }] }  (top 10)
//   POST /api/scores  { tag, t, n }        → { tag, list, id }                 (the new entry's id)
//   DELETE /api/scores?tag=normal&id=…     → { tag, list }   removes a score; needs the header x-admin-key: <ADMIN_KEY>
// tag: easy | normal | hard | daily-YYYYMMDD | test     t: seconds left     n: player name
// Every score is its own small file in Vercel Blob, so two saves at once never overwrite each other.
import { put, list, del } from '@vercel/blob';

const LIMIT = { easy: 420, normal: 300, hard: 180, daily: 300, test: 300 };
const KEEP = 40; // scores kept per board; the rest are deleted
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'porn', 'nigg', 'jalab', 'qanjiq', 'sikay', 'sikam', 'skay', 'onangn', 'dalbayob', 'qotoq', 'gandon', 'pidr', 'xuy',
  'хуй', 'хуя', 'пизд', 'бля', 'еба', 'ёба', 'сука', 'мудак', 'пидор', 'гандон', 'жалаб', 'далбаёб'];

const day = off => { const d = new Date(Date.now() + off * 864e5); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
// the level a tag belongs to, or null; a daily board is open from the day before to the day after (time zones)
function level(tag) {
  const m = /^(easy|normal|hard|test)$|^daily-(\d{8})$/.exec(tag || '');
  if (!m) return null;
  if (m[2] && ![-1, 0, 1].map(day).includes(+m[2])) return null;
  return m[1] || 'daily';
}
const cleanName = n => String(n ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const rude = n => { const s = n.toLowerCase().replace(/[^\p{L}]/gu, ''); return BAD.some(w => s.includes(w)); };

// scores/<tag>/<t>-<time saved>-<random>-<name as base64url>
const path = (tag, t, d, r, n) => `scores/${tag}/${t}-${d}-${r}-${Buffer.from(n).toString('base64url')}`;
function parse(b) {
  const m = /\/(\d+)-(\d+)-([a-z0-9]+)-([\w-]*)$/.exec(b.pathname);
  return m && { n: Buffer.from(m[4], 'base64url').toString(), t: +m[1], d: +m[2], id: m[2] + '-' + m[3], url: b.url };
}
async function board(tag) {
  const all = []; let cursor;
  do { const r = await list({ prefix: `scores/${tag}/`, cursor, limit: 1000 }); all.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
  return all.map(parse).filter(Boolean).sort((a, b) => b.t - a.t || a.d - b.d);
}
const top = all => all.slice(0, 10).map(({ n, t, d, id }) => ({ n, t, d, id }));

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS'); // DELETE is for the teacher, from a terminal
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const tag = String(req.query.tag || '');
      if (!level(tag)) return res.status(400).json({ error: 'tag' });
      res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=30');
      return res.status(200).json({ tag, list: top(await board(tag)) });
    }
    if (req.method === 'POST') {
      res.setHeader('Cache-Control', 'no-store');
      let body; try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}; } catch { return res.status(400).json({ error: 'json' }); }
      const tag = String(body.tag || ''), lv = level(tag), t = Number(body.t), n = cleanName(body.n);
      if (!lv) return res.status(400).json({ error: 'tag' });
      if (!Number.isInteger(t) || t < 1 || t >= LIMIT[lv]) return res.status(400).json({ error: 'time' });
      if (!n) return res.status(400).json({ error: 'name' });
      if (rude(n)) return res.status(400).json({ error: 'rude' });
      const d = Date.now(), r = Math.random().toString(36).slice(2, 8);
      await put(path(tag, t, d, r, n), '1', { access: 'public', addRandomSuffix: false, contentType: 'text/plain' });
      const all = await board(tag);
      if (all.length > KEEP) await del(all.slice(KEEP).map(s => s.url));
      return res.status(200).json({ tag, list: top(all), id: d + '-' + r });
    }
    if (req.method === 'DELETE') {
      res.setHeader('Cache-Control', 'no-store');
      const key = process.env.ADMIN_KEY, tag = String(req.query.tag || ''), id = String(req.query.id || '');
      if (!key || req.headers['x-admin-key'] !== key) return res.status(403).json({ error: 'key' });
      if (!/^(easy|normal|hard|test|daily-\d{8})$/.test(tag)) return res.status(400).json({ error: 'tag' });
      const all = await board(tag), gone = all.filter(s => s.id === id);
      if (!gone.length) return res.status(404).json({ error: 'id' });
      await del(gone.map(s => s.url));
      return res.status(200).json({ tag, list: top(all.filter(s => s.id !== id)) });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'server' });
  }
}
