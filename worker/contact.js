/* ご相談フォームの受け口（POST /api/contact）。
   入力された内容を、Koshin Studio のメールへ 1 通送るだけ。どこにも保存しない。
   返信先（Reply-To）を相談した人のアドレスにしてあるので、届いたメールに「返信」すれば、そのまま相手に返る。

   送り方：Cloudflare の Email Routing（send_email の束ね MAIL）。確認済みの自分の宛先へ送る分には無料。
   迷惑な送信への備え：同じ場所（Origin）からの POST だけ受ける／人には見えない欄（website）が埋まっていたら捨てる／
   同じ IP からは 30 秒に 1 通まで／長さに上限 */

export const TO = 'koshinstudio88@gmail.com';
export const FROM = 'form@koshinstudio.com';
const ORIGIN = 'https://koshinstudio.com';
const LIMIT = { name: 80, email: 200, what: 60, when: 40, budget: 40, body: 4000 };

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const oneLine = (v, max) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
const b64 = (s) => {
  const bytes = new TextEncoder().encode(s); let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
};
/* 見出しの行に日本語を入れるときの書き方（RFC 2047）。長い題は 1 かたまり 45 バイトずつに分ける */
const word = (s) => {
  const out = []; let cur = '';
  for (const ch of s) {
    if (new TextEncoder().encode(cur + ch).length > 45) { out.push(cur); cur = ''; }
    cur += ch;
  }
  if (cur) out.push(cur);
  return out.map((p) => `=?UTF-8?B?${b64(p)}?=`).join('\r\n ');
};

/** 入力を確かめて、送る中身にする。だめなら { error } */
export function parse(data, lang) {
  if (!data || typeof data !== 'object') return { error: 'bad' };
  if (oneLine(data.website, 10)) return { spam: true };          // 人には見えない欄。機械だけが埋める
  const f = {};
  for (const k of ['name', 'email', 'what', 'when', 'budget']) f[k] = oneLine(data[k], LIMIT[k]);
  f.body = String(data.body == null ? '' : data.body).replace(/\r\n?/g, '\n').trim().slice(0, LIMIT.body);
  if (!/^[^\s@<>"',;:\\]+@[^\s@<>"',;:\\]+\.[A-Za-z]{2,}$/.test(f.email)) return { error: 'email' };
  if (f.body.length < 5) return { error: 'body' };
  const en = lang === 'en';
  const L = en
    ? { what: 'What', when: 'When', budget: 'Budget', name: 'Name', email: 'Email', body: 'Details', subj: 'Inquiry' }
    : { what: '作りたいもの', when: 'ご希望の時期', budget: 'ご予算の目安', name: 'お名前', email: 'メール', body: '内容', subj: 'ご相談' };
  const text = [
    `${L.what}: ${f.what || '-'}`, `${L.when}: ${f.when || '-'}`, `${L.budget}: ${f.budget || '-'}`,
    `${L.name}: ${f.name || '-'}`, `${L.email}: ${f.email}`, '', `${L.body}:`, f.body, '',
    '--', 'koshinstudio.com のご相談フォームから届きました。このメールに返信すると、相談した方に届きます。',
  ].join('\n');
  const subject = `[${L.subj}] ${f.what || (en ? 'Not decided' : '未定')}${f.name ? `（${f.name} 様）` : ''}`;
  return { f, text, subject };
}

/** メール 1 通ぶんの生の文（MIME）。本文は UTF-8 を base64 にして 76 字で折る */
export function mime({ subject, text, replyTo, now = new Date(), id = crypto.randomUUID() }) {
  const body = b64(text).replace(/(.{76})/g, '$1\r\n');
  return [
    `From: ${word('Koshin Studio 相談フォーム')} <${FROM}>`,
    `To: <${TO}>`,
    `Reply-To: <${replyTo}>`,
    `Subject: ${word(subject)}`,
    `Date: ${now.toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${id}@koshinstudio.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '', body, '',
  ].join('\r\n');
}

/** 同じ IP からは 30 秒に 1 通まで（Cache に印を置く。保存する中身は無い） */
async function tooSoon(request) {
  if (typeof caches === 'undefined' || !caches.default) return false;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const key = new Request('https://koshinstudio.com/__contact-rate/' + encodeURIComponent(ip));
  if (await caches.default.match(key)) return true;
  await caches.default.put(key, new Response('1', { headers: { 'Cache-Control': 'max-age=30' } }));
  return false;
}

export async function handleContact(request, env, deps = {}) {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'method' });
  if (request.headers.get('Origin') !== ORIGIN) return json(403, { ok: false, error: 'origin' });
  if (Number(request.headers.get('Content-Length') || 0) > 20000) return json(413, { ok: false, error: 'large' });
  let data; try { data = await request.json(); } catch (_) { return json(400, { ok: false, error: 'bad' }); }
  const p = parse(data, data && data.lang);
  if (p.spam) return json(200, { ok: true });                    // 機械には成功に見せて、何も送らない
  if (p.error) return json(400, { ok: false, error: p.error });
  if (await (deps.tooSoon || tooSoon)(request)) return json(429, { ok: false, error: 'soon' });
  if (!env || !env.MAIL) return json(503, { ok: false, error: 'off' });
  try {
    const raw = mime({ subject: p.subject, text: p.text, replyTo: p.f.email });
    const make = deps.make || (async (from, to, r) => { const { EmailMessage } = await import('cloudflare:email'); return new EmailMessage(from, to, r); });
    await env.MAIL.send(await make(FROM, TO, raw));
  } catch (e) {
    console.error('contact: 送れなかった', e && e.message);
    return json(502, { ok: false, error: 'send' });
  }
  return json(200, { ok: true });
}
