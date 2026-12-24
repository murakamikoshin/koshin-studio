import { readFileSync } from 'node:fs';
const S = JSON.parse(readFileSync(new URL('../dist/songs.json', import.meta.url), 'utf8'));
const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
let bad = 0; const no = (m) => { console.log('bad', m); bad++; };
if (S.length !== 366) no('曲数 ' + S.length);
S.forEach((e, i) => {
  const [name, k, m, bar, pk, sd, d] = e;
  if (!name || !(k >= 0 && k < 12) || ![0, 1, 2, 3].includes(m) || !(bar > 0) || !(pk >= 0) || !(sd >= 100 && sd <= 400) || typeof d !== 'string' || d.length % 2) return no(i + ' ' + name);
  let slots = 0, notes = 0;
  for (let j = 0; j < d.length; j += 2) {
    const c = d.charCodeAt(j), n = d.charCodeAt(j + 1) - 48;
    if (!(n >= 1 && n <= 32)) return no(i + ' 長さ ' + name);
    if (c !== 32) { const midi = c - 8; if (midi < 50 || midi > 100) return no(i + ' 高さ ' + name); notes++; }
    slots += n;
  }
  if (slots < 24 || notes < 12) no(i + ' 短い ' + name);
});
if (new Set(S.map((e) => e[0])).size !== S.length) no('題名の重複');
if (!html.includes('INFINITY REFLECTION') || !html.includes("fetch('songs.json')")) no('index.html');
const m = html.match(/<script>\{([\s\S]*)\}<\/script>/); try { new Function(m[1]); } catch (e) { no('script ' + e.message); }
/* ゲーム側とランキング側（api/worker.js）で、同じ狙いが同じスコアになるか */
{
  const src = html.slice(html.indexOf('const RINGS=500;'), html.indexOf('/* ==== 画面 ==== */'));
  const game = new Function(src + ';return{board,shoot}')();
  const api = await import('../api/worker.js');
  let r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  let diff = 0;
  for (let i = 0; i < 4000; i++) {
    const seed = 20260101 + Math.floor(rnd() * 1300), p = Math.floor(rnd() * 3600), d = 600 + Math.floor(rnd() * 2401);
    if (game.shoot(game.board(seed), p, d) !== api.shoot(api.board(seed), p, d)) diff++;
  }
  if (diff) no('ゲームとランキングでスコアが食い違う: ' + diff);
  if (api.cleanName('  <b>abc</b>  ') !== 'babc/b' || api.cleanName('') !== 'PLAYER') no('cleanName');
  /* あとから足す分（api/ng.js）：区切りや大文字小文字を変えても当たる。足していない名前には当たらない */
  if (api.cleanName('Bad.Word_9', ['badword']) !== 'PLAYER' || api.cleanName('ＢＡＤ ｗｏｒｄ', ['badword']) !== 'PLAYER' || api.cleanName('goodname', ['badword']) !== 'goodname') no('ng');
  const { NG } = await import('../api/ng.js');
  if (!Array.isArray(NG) || NG.some((w) => typeof w !== 'string')) no('api/ng.js は文字の並びにする');
  console.log('score parity', 4000 - diff, '/ 4000');
}
console.log('songs', S.length, 'bad', bad);
process.exit(bad ? 1 : 0);
