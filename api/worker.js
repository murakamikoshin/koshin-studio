/* INFINITY REFLECTION のランキング。
   送られてくるのは「日付・端末の番号・名前・発射点・狙い」だけ。
   スコアは、ここで同じ1発を計算し直して決める（点数を書き換えて送っても通らない）。

   GET  /api/board?day=YYYY-MM-DD&id=…   その日の上位50と、自分の順位
   POST /api/score {day,id,name,p,d}     1発ぶんを記録（1日5発まで。いちばん良い1発が残る）
   POST /api/name  {day,id,name}         名前を変える */

import { NG } from './ng.js';

/* ==== 計算：dist/index.html と同じ。変えるときは両方（test/check.mjs が突き合わせる） ==== */
const RINGS = 500;
const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const wr = (a) => { a = a % 360; return a > 180 ? a - 360 : a <= -180 ? a + 360 : a; };
export function board(seed) {
  const r = rng(seed), B = []; let n = 0, i = 0;
  while (n < RINGS) {
    let m = 20 + Math.floor(r() * 17); if (RINGS - n - m < 16) m = RINGS - n;
    B.push({ s: n, e: n + m, a: r() * 360, h: 17 + r() * 9, w: (r() < .5 ? -1 : 1) * (5 + r() * 20), k: (r() < .5 ? -1 : 1) * (5 + r() * 9), c: i++ % 5 }); n += m;
  }
  return B;
}
export function shoot(B, p, d) {
  let phi = p / 10, al = d / 10, n = 0, hit = 0, i = 0;
  for (;;) {
    phi += al; let rel = 0;
    while (i < B.length && Math.abs(rel = wr(phi - B[i].a - B[i].w * hit)) < B[i].h) { n = B[i].e; al = Math.min(300, Math.max(60, al + B[i].k * rel / B[i].h)); i++; }
    const out = i >= B.length;
    if (!out) { hit++; n++; if (n >= B[i].e) i++; }
    if (out || i >= B.length) return hit;
  }
}

/* ==== 名前 ==== */
const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fag', 'rape', 'nazi', 'hitler', 'penis', 'vagina', 'porn', 'sex',
  '死ね', 'しね', '殺す', 'ころす', 'ちんこ', 'ちんぽ', 'まんこ', 'うんこ', 'きちがい', 'ガイジ', 'がいじ', 'レイプ', 'セックス', 'エロ', '障害者', 'チョン'];
/* 比べるときの形：大文字小文字・全角半角・空白と区切りの違いをならす */
const key = (v) => String(v).normalize('NFKC').toLowerCase().replace(/[\s._\-・ー]/g, '');
/* あとから足した分（api/ng.js）。空の行や、短すぎて何にでも当たる1文字は見ない */
const MORE = NG.map(key).filter((w) => [...w].length >= 2);
export function cleanName(v, more = MORE) {
  let s = String(v == null ? '' : v).normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim();
  s = [...s].slice(0, 12).join('').trim();
  const k = key(s);
  if (!s || BAD.some((w) => k.includes(w)) || more.some((w) => k.includes(w))) return 'PLAYER';
  return s;
}

const ORIGINS = ['https://koshinstudio.com', 'https://infinity-reflection.pages.dev'];
const ID = /^[a-z0-9]{12,32}$/;
const DAYRE = /^\d{4}-\d{2}-\d{2}$/;
const jstDay = (off = 0) => new Date(Date.now() + 324e5 + off * 864e5).toISOString().slice(0, 10);
const cors = (req) => {
  const o = req.headers.get('Origin');
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
};
const J = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^.*\/api(?=\/|$)/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    let body = null, day;
    if (req.method === 'POST') {
      const t = await req.text();
      if (t.length > 400) return J({ error: 'big' }, 413, cors(req));
      try { body = JSON.parse(t); } catch (e) { return J({ error: 'json' }, 400, cors(req)); }
      if (!body || typeof body !== 'object') return J({ error: 'json' }, 400, cors(req));
      day = body.day;
    } else if (req.method === 'GET') day = url.searchParams.get('day');
    else return J({ error: 'method' }, 405, cors(req));
    if (typeof day !== 'string' || !DAYRE.test(day)) return J({ error: 'day' }, 400, cors(req));
    /* 見られるのは今日と昨日。書けるのは今日だけ（日付は日本時間） */
    const today = jstDay();
    if (day !== today && !(req.method === 'GET' && day === jstDay(-1))) return J({ error: 'closed', today }, 400, cors(req));
    const stub = env.DAY.get(env.DAY.idFromName(day));
    const res = await stub.fetch('https://day' + path + url.search, {
      method: req.method, body: body ? JSON.stringify(body) : undefined,
      headers: { 'x-ip': req.headers.get('CF-Connecting-IP') || '' },
    });
    return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
  },
};

export class Day {
  constructor(ctx) {
    this.ctx = ctx; this.sql = ctx.storage.sql; this.hits = new Map(); this.B = null;
    this.sql.exec('CREATE TABLE IF NOT EXISTS s(id TEXT PRIMARY KEY,n TEXT,s INTEGER,p INTEGER,d INTEGER,c INTEGER,t INTEGER)');
  }
  /* 上位50と自分の順位。ほかの人の狙い（p,d）は返さない（写せば同じ点が出てしまうため） */
  view(id) {
    const total = this.sql.exec('SELECT COUNT(*) AS c FROM s').one().c;
    const top = this.sql.exec('SELECT id,n,s FROM s ORDER BY s DESC,t ASC LIMIT 50').toArray().map((r) => ({ n: cleanName(r.n), s: r.s, me: r.id === id ? 1 : 0 }));
    let me = null;
    if (id) {
      const m = this.sql.exec('SELECT n,s,c,t FROM s WHERE id=?', id).toArray()[0];
      if (m) me = { rank: this.sql.exec('SELECT COUNT(*) AS c FROM s WHERE s>? OR (s=? AND t<?)', m.s, m.s, m.t).one().c + 1, s: m.s, c: m.c, n: cleanName(m.n) };
    }
    return { total, top, me };
  }
  async fetch(req) {
    const url = new URL(req.url), path = url.pathname, now = Date.now();
    /* 同じ所から1分に40回まで */
    const ip = req.headers.get('x-ip') || '', h = this.hits.get(ip) || [0, now];
    if (now - h[1] > 60000) { h[0] = 0; h[1] = now; } h[0]++; this.hits.set(ip, h);
    if (this.hits.size > 5000) this.hits.clear();
    if (h[0] > 40) return J({ error: 'slow' }, 429);
    if (req.method === 'GET' && path === '/board') { const id = url.searchParams.get('id') || ''; return J(this.view(ID.test(id) ? id : '')); }
    if (req.method === 'POST') {
      const b = await req.json(), id = String(b.id || '');
      if (!ID.test(id)) return J({ error: 'id' }, 400);
      if (path === '/name') { this.sql.exec('UPDATE s SET n=? WHERE id=?', cleanName(b.name), id); return J(this.view(id)); }
      if (path === '/score') {
        const p = b.p, d = b.d;
        if (!Number.isInteger(p) || !Number.isInteger(d) || p < 0 || p > 3599 || d < 600 || d > 3000) return J({ error: 'aim' }, 400);
        if (!this.B) this.B = board(+String(b.day).replace(/-/g, ''));
        const score = shoot(this.B, p, d), n = cleanName(b.name);
        const cur = this.sql.exec('SELECT s,c FROM s WHERE id=?', id).toArray()[0];
        if (!cur) {
          if (this.sql.exec('SELECT COUNT(*) AS c FROM s').one().c >= 20000) return J({ error: 'full' }, 429);
          this.sql.exec('INSERT INTO s(id,n,s,p,d,c,t) VALUES(?,?,?,?,?,1,?)', id, n, score, p, d, now);
          /* 4日たったら、この日の入れ物ごと消す */
          await this.ctx.storage.setAlarm(now + 4 * 864e5);
        } else if (cur.c < 5) {
          if (score > cur.s) this.sql.exec('UPDATE s SET n=?,s=?,p=?,d=?,c=c+1,t=? WHERE id=?', n, score, p, d, now, id);
          else this.sql.exec('UPDATE s SET n=?,c=c+1 WHERE id=?', n, id);
        }
        return J({ ...this.view(id), score });
      }
    }
    return J({ error: 'nf' }, 404);
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
