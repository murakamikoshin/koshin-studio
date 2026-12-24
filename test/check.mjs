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
console.log('songs', S.length, 'bad', bad);
process.exit(bad ? 1 : 0);
