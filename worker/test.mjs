/* 中継の判定だけを確かめる。外へは出ないよう、fetch を差し替える。
       node worker/test.mjs
*/
import mod from './index.js';
import { ABOUT, aboutHtml } from './about.js';

let asked = null;
globalThis.fetch = async (req) => {
  asked = typeof req === 'string' ? req : req.url;
  return new Response('（配信元の中身）', { headers: { 'Content-Type': 'text/html' } });
};

const cases = [
  ['/play/sushitsumu/',            'そのまま中継'],
  ['/app/sushitsumu/',             '入口が違えば別扱い'],
  ['/play/sushitsumu/?lang=en',    'クエリを引き継ぐ'],
  ['/play/sushitsumu/favicon.svg', '中のファイルも中継'],
  ['/play/sushitsumu',             '末尾の / を足して送り直す'],
  ['/play/stopwatch10/',           '二本目も中継'],
  ['/play/',                       '作品一覧へ返す'],
  ['/play/しらないやつ/',            '知らない作品'],
  ['/works/',                      'ここが受ける道ではない'],
];

let bad = 0;
for (const [path, name] of cases) {
  asked = null;
  const res = await mod.fetch(new Request('https://koshinstudio.com' + path));
  const loc = res.headers.get('location') || '';
  const line = `${res.status}${loc ? ' → ' + loc : ''}${asked ? '  取りに行った先: ' + asked : ''}`;
  console.log(`${name.padEnd(22)} ${path.padEnd(28)} ${line}`);
}

/* 肝心なところだけ、機械でも確かめる */
const check = async (path, want) => {
  asked = null;
  const res = await mod.fetch(new Request('https://koshinstudio.com' + path));
  const got = { status: res.status, loc: res.headers.get('location'), asked };
  const ok = Object.keys(want).every((k) => String(got[k]) === String(want[k]));
  if (!ok) { console.error('× ' + path, JSON.stringify(got), '≠', JSON.stringify(want)); bad = 1; }
};
await check('/play/sushitsumu/', { status: 200, asked: 'https://sushitsumu.pages.dev/' });
await check('/play/kaeru-sekai/', { status: 200, asked: 'https://kaeru-sekai.pages.dev/' });
await check('/play/dopagaki/', { status: 200, asked: 'https://dopagaki-36i.pages.dev/' });
await check('/play/dopagaki/game.js', { status: 200, asked: 'https://dopagaki-36i.pages.dev/game.js' });
await check('/play/best-answer/', { status: 200, asked: 'https://best-answer-ateru.pages.dev/' });
await check('/play/best-answer/q1.js', { status: 200, asked: 'https://best-answer-ateru.pages.dev/q1.js' });
await check('/play/infinity-reflection/', { status: 200, asked: 'https://infinity-reflection.pages.dev/' });
await check('/play/infinity-reflection/songs.json', { status: 200, asked: 'https://infinity-reflection.pages.dev/songs.json' });
await check('/play/kaeru-dani/', { status: 301, loc: 'https://koshinstudio.com/play/kaeru-sekai/' });
await check('/play/sushitsumu/?lang=en', { status: 200, asked: 'https://sushitsumu.pages.dev/?lang=en' });
await check('/play/sushitsumu', { status: 301, loc: 'https://koshinstudio.com/play/sushitsumu/' });
await check('/play/', { status: 302, loc: 'https://koshinstudio.com/works/' });
await check('/play/nope/', { status: 404 });
await check('/works/', { status: 404 });
await check('/app/sushitsumu/', { status: 404 });   /* play のものは app には無い */
/* 作品が増えたら、ここにも一行足す。ROUTES を書き換えただけで
   出し忘れても気づけるようにしておく */
await check('/play/stopwatch10/', { status: 200, asked: 'https://stopwatch10.pages.dev/' });
await check('/play/tube-drift/', { status: 200, asked: 'https://tube-drift.pages.dev/' });
await check('/app/', { status: 302, loc: 'https://koshinstudio.com/works/' });
await check('/app/nope/', { status: 404 });
await check('/app/shindananime/', { status: 200, asked: 'https://shindananime.pages.dev/' });
/* トレカダッシュの Web版は休止中：紹介ページへ送る */
await check('/app/torecadash/', { status: 302, loc: 'https://koshinstudio.com/works/torecadash/' });
await check('/app/torecadash/g/pokemon/', { status: 302, loc: 'https://koshinstudio.com/works/torecadash/' });

/* 束ねた記録：旧 URL は新しい記事のその節へ 301、ほかの記事はそのまま Pages へ通す */
await check('/notes/store-name-variants/', { status: 301, loc: 'https://koshinstudio.com/notes/tcg-store-matching/#s1' });
await check('/notes/store-name-variants', { status: 301, loc: 'https://koshinstudio.com/notes/tcg-store-matching/#s1' });
await check('/notes/notify-gate/index.md', { status: 301, loc: 'https://koshinstudio.com/notes/data-repair/#s7' });
await check('/en/notes/vps-migration/', { status: 301, loc: 'https://koshinstudio.com/en/notes/scheduled-jobs/#s1' });
await check('/notes/anago/', { status: 200, asked: 'https://koshinstudio.com/notes/anago/' });
await check('/en/notes/', { status: 200, asked: 'https://koshinstudio.com/en/notes/' });
await check('/notes/tcg-store-matching/', { status: 200, asked: 'https://koshinstudio.com/notes/tcg-store-matching/' });

/* 守りの頭：中継した物には HSTS と nosniff が付く */
{
  const res = await mod.fetch(new Request('https://koshinstudio.com/play/sushitsumu/'));
  if (!/max-age=31536000/.test(res.headers.get('strict-transport-security') || '')
    || res.headers.get('x-content-type-options') !== 'nosniff') {
    console.error('× 中継の守りの頭が付いていない'); bad = 1;
  }
}

/* 遊ぶ画面に足す文章（about.js）。中継している遊ぶ作品には全部あること、
   張ったリンクの先がサイトにあること、文章が薄すぎないことを確かめる */
{
  const { existsSync } = await import('node:fs');
  const root = new URL('..', import.meta.url).pathname;
  for (const slug of ['sushitsumu', 'stopwatch10', 'kaeru-sekai', 'tube-drift', 'dopagaki', 'best-answer', 'infinity-reflection']) {
    const h = aboutHtml(slug);
    if (!h) { console.error('× about.js に ' + slug + ' が無い'); bad = 1; continue; }
    const text = ABOUT[slug].html.replace(/<[^>]+>/g, '').replace(/\s+/g, '');
    if (text.length < 500) { console.error('× about.js の ' + slug + ' が短い（' + text.length + ' 字）'); bad = 1; }
    for (const m of ABOUT[slug].html.matchAll(/href="(\/[^"#?]*)"/g)) {
      const p = root + m[1].replace(/^\//, '');
      const ok = existsSync(p + (p.endsWith('/') ? 'index.html' : '')) || existsSync(p + '.html');
      if (!ok) { console.error('× about.js（' + slug + '）のリンク先が無い: ' + m[1]); bad = 1; }
    }
    console.log('about ' + slug.padEnd(12) + ' ' + ABOUT[slug].mode.padEnd(5) + ' ' + text.length + ' 字');
  }
  if (aboutHtml('shindananime') !== null) { console.error('× 表に無い作品に足している'); bad = 1; }
}

/* 遊ぶ画面に足す札の表（meta.js。build.mjs が書く）。中継している作品には全部あること、
   構造化データが読める形（JSON）で、名前と説明と自分の住所が入っていることを確かめる */
{
  const { META } = await import('./meta.js');
  for (const key of ['play/sushitsumu', 'play/stopwatch10', 'play/kaeru-sekai', 'play/tube-drift', 'play/dopagaki', 'play/best-answer', 'play/infinity-reflection', 'app/shindananime']) {
    const m = META[key];
    if (!m) { console.error('× meta.js に ' + key + ' が無い（node build.mjs で書き直す）'); bad = 1; continue; }
    if (!m.name || !m.desc || m.desc.length < 30) { console.error('× meta.js の ' + key + ' の名前か説明が無い・短い'); bad = 1; }
    try {
      const g = JSON.parse(m.ld)['@graph'];
      if (g[0].url !== 'https://koshinstudio.com/' + key + '/') { console.error('× meta.js の ' + key + ' の住所が違う: ' + g[0].url); bad = 1; }
      if (!g.some((x) => x['@type'] === 'BreadcrumbList')) { console.error('× meta.js の ' + key + ' にパンくずが無い'); bad = 1; }
    } catch (e) { console.error('× meta.js の ' + key + ' の構造化データが読めない'); bad = 1; }
  }
  console.log('meta  ' + Object.keys(META).length + ' 作品ぶん');
}

/* ご相談フォームの受け口（contact.js）。外へは送らず、送るはずの中身を受け取って確かめる */
{
  const { handleContact, mime, parse, TO, FROM } = await import('./contact.js');
  const sent = [];
  const env = { MAIL: { send: async (m) => { sent.push(m); } } };
  const deps = { make: async (from, to, raw) => ({ from, to, raw }), tooSoon: async () => false };
  const post = (body, headers = {}) => new Request('https://koshinstudio.com/api/contact', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://koshinstudio.com', ...headers }, body: JSON.stringify(body),
  });
  const good = { what: 'iPhone アプリ', when: '2〜3か月以内', budget: '10万〜30万円', name: '山田 太郎', email: 'taro@example.com', body: '予約を受け付けるアプリを作りたいです。' };
  const expect = async (name, res, status, extra = () => true) => {
    const r = await res; const j = await r.json().catch(() => ({}));
    if (r.status !== status || !extra(j)) { console.error('× contact: ' + name, r.status, JSON.stringify(j)); bad = 1; }
  };
  await expect('ふつうに送れる', handleContact(post(good), env, deps), 200, (j) => j.ok === true);
  if (sent.length !== 1) { console.error('× contact: 1 通だけ送るはずが ' + sent.length); bad = 1; }
  else {
    const { from, to, raw } = sent[0];
    const bodyB64 = raw.split('\r\n\r\n')[1].replace(/\r\n/g, '');
    const text = new TextDecoder().decode(Uint8Array.from(atob(bodyB64), (c) => c.charCodeAt(0)));
    const ok = from === FROM && to === TO && /^Reply-To: <taro@example\.com>$/m.test(raw) && /^Subject: =\?UTF-8\?B\?/m.test(raw)
      && text.includes('予約を受け付けるアプリ') && text.includes('山田 太郎') && !/[^\x00-\x7f]/.test(raw);
    if (!ok) { console.error('× contact: メールの中身が違う\n' + raw.slice(0, 400)); bad = 1; }
  }
  await expect('メールアドレスが無い', handleContact(post({ ...good, email: '' }), env, deps), 400, (j) => j.error === 'email');
  await expect('内容が空', handleContact(post({ ...good, body: '' }), env, deps), 400, (j) => j.error === 'body');
  await expect('よそのサイトからの送信', handleContact(post(good, { Origin: 'https://example.com' }), env, deps), 403);
  await expect('GET は受けない', handleContact(new Request('https://koshinstudio.com/api/contact'), env, deps), 405);
  await expect('続けて送ると待たせる', handleContact(post(good), env, { ...deps, tooSoon: async () => true }), 429);
  await expect('束ねが無ければ 503', handleContact(post(good), {}, deps), 503);
  await expect('送れなかったら 502', handleContact(post(good), { MAIL: { send: async () => { throw new Error('x'); } } }, deps), 502);
  const before = sent.length;
  await expect('機械が埋める欄が入っていたら、送らずに成功を返す', handleContact(post({ ...good, website: 'http://spam' }), env, deps), 200);
  if (sent.length !== before) { console.error('× contact: 迷惑な送信を送ってしまった'); bad = 1; }
  /* 見出しの行に改行を混ぜて、宛先などを差し込めないこと */
  const inj = parse({ ...good, name: 'a\r\nBcc: x@example.com', what: 'x\nSubject: y' });
  const rawInj = mime({ subject: inj.subject, text: inj.text, replyTo: inj.f.email });
  if (/^Bcc:/m.test(rawInj) || rawInj.split('\r\n').filter((l) => /^Subject:/.test(l)).length !== 1) { console.error('× contact: 見出しを差し込めてしまう'); bad = 1; }
  if (parse({ ...good, email: 'a@b.com\r\nBcc: x@y.com' }).error !== 'email') { console.error('× contact: 改行入りのアドレスを通した'); bad = 1; }
  /* 中継の入口から、ちゃんとここへ来ること */
  const viaIndex = await mod.fetch(post(good), env);
  if (viaIndex.status !== 503 && viaIndex.status !== 200 && viaIndex.status !== 502) { console.error('× contact: 入口から届かない ' + viaIndex.status); bad = 1; }
  console.log('contact 受け口の判定 ' + (bad ? '×' : '○'));
}

console.log(bad ? '\n合わないところがあります' : '\n判定はすべて狙いどおり。');
process.exit(bad);
