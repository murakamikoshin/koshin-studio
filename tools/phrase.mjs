/* 日本語の見出しや短い文を、文節の切れ目でだけ折り返すようにする。
   切れ目に <wbr class="bx"> を入れ、CSS 側は word-break:keep-all（style.css の「文節で折り返す」）。
   切れ目の判定は BudouX（Google、Apache-2.0）の日本語モデル data/budoux-ja.json と同じ計算。
   build.mjs が最初に全部はがし（strip）、最後に入れ直す（apply）。何度回しても同じ結果になる。 */
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const model = JSON.parse(readFileSync(root + '/data/budoux-ja.json', 'utf8'));
const total = Object.values(model).flatMap((g) => Object.values(g)).reduce((a, b) => a + b, 0);
const g = (k, key) => (model[k] && model[k][key]) || 0;
const MARK = '<wbr class="bx">';
/* 途中で切らない言葉：作品名など（モデルが「な｜ぞってラン」のように割ることがある） */
const _works = JSON.parse(readFileSync(root + '/data/works.json', 'utf8'));
const KEEP = [...new Set([...(Array.isArray(_works) ? _works : _works.works).map((w) => w.title), 'Koshin Studio', 'App Store', 'すうせるあ']
  .filter((t) => t && t.length > 1))];
const JA = /[\u3040-\u30ff\u4e00-\u9fff]/;
const ASCII = /[A-Za-z0-9]/;
const NO_BREAK_BEFORE = /[、。，．）」』】〕！？!?:：;・ー〜…%％）)\]]/;
const NO_BREAK_AFTER = /[（「『【〔(\[]/;

export function phrases(text) {
  const c = [...text];
  const out = [];
  let cur = c[0] || '';
  for (let i = 1; i < c.length; i++) {
    let s = -total;
    if (i > 2) s += 2 * (g('UW1', c[i - 3]) + g('TW1', c[i - 3] + c[i - 2] + c[i - 1]));
    if (i > 1) s += 2 * (g('UW2', c[i - 2]) + g('BW1', c[i - 2] + c[i - 1]) + g('TW2', c[i - 2] + c[i - 1] + c[i]));
    s += 2 * (g('UW3', c[i - 1]) + g('UW4', c[i]) + g('BW2', c[i - 1] + c[i]));
    if (i + 1 < c.length) s += 2 * (g('UW5', c[i + 1]) + g('BW3', c[i] + c[i + 1]) + g('TW3', c[i - 1] + c[i] + c[i + 1]));
    if (i + 2 < c.length) s += 2 * (g('UW6', c[i + 2]) + g('TW4', c[i] + c[i + 1] + c[i + 2]));
    const ok = s > 0
      && !(ASCII.test(c[i - 1]) && ASCII.test(c[i]))
      && !NO_BREAK_BEFORE.test(c[i]) && !NO_BREAK_AFTER.test(c[i - 1])
      && c[i] !== ' ' && c[i - 1] !== ' ';
    if (ok) { out.push(cur); cur = c[i]; } else cur += c[i];
  }
  out.push(cur);
  /* 1 文字だけの切れ端と、作品名の途中の切れ目はつなぎ直す */
  const cut = new Set(); let pos = 0;
  for (const ph of out) { if (pos) cut.add(pos); pos += ph.length; }
  for (const k of KEEP) { let at = text.indexOf(k); while (at >= 0) { for (let j = at + 1; j < at + k.length; j++) cut.delete(j); at = text.indexOf(k, at + 1); } }
  const pts = [...cut].sort((x, y) => x - y); const res = []; let last = 0;
  for (const c2 of pts) { if (c2 - last < 2) continue; res.push(text.slice(last, c2)); last = c2; }
  res.push(text.slice(last));
  return res;
}

/* 要素の中身（タグ混じり）に切れ目を入れる。
   文節はタグをまたいで判定する（<span>企画から</span><span>公開まで</span> の間も切れ目になる）。
   切れ目がタグの直後に来たら、開始タグの手前へ出す。iPhone の Safari は keep-all のとき
   インライン要素どうしの境目では折り返さず、nowrap の中の <wbr> も効かないため */
function inner(html) {
  const tok = html.split(/(<[^>]+>|&[a-zA-Z#0-9]+;|\u0000\d+\u0000)/).filter((t) => t !== '');
  const isText = (t) => t[0] !== '<' && t[0] !== '\u0000';
  const plain = tok.filter(isText).map((t) => (t[0] === '&' ? '\u00a0' : t)).join('');
  if (!JA.test(plain)) return html;
  /* 切れ目の位置（plain の何文字目の前か。UTF-16 の位置） */
  const cuts = new Set(); let pos = 0;
  for (const ph of phrases(plain)) { if (pos) cuts.add(pos); pos += ph.length; }
  const out = []; pos = 0;
  for (const t of tok) {
    if (!isText(t)) { out.push(t); continue; }
    if (t[0] === '&') { if (cuts.has(pos)) out.push(MARK); out.push(t); pos += 1; continue; }
    let buf = '';
    for (let i = 0; i < t.length; i++) {
      if (cuts.has(pos + i)) {
        if (i === 0) {
          /* チャンクの先頭：直前に並ぶ開始タグの手前へ */
          let k = out.length;
          while (k > 0 && /^<[a-zA-Z]/.test(out[k - 1]) && !/^<(br|wbr|img|svg)\b/i.test(out[k - 1])) k--;
          if (k === 0 || out[k - 1] !== MARK) out.splice(k, 0, MARK);
        } else buf += MARK;
      }
      buf += t[i];
    }
    out.push(buf); pos += t.length;
  }
  return out.join('');
}

export const strip = (html) => html.split(MARK).join('');

const TAGS = /<(h[1-4]|summary|figcaption)(\s[^>]*)?>([\s\S]*?)<\/\1>/g;
const CLS = /<(p|a|span)(\s[^>]*class="(?:[^"]*\s)?(?:lead|btn|lp-proof|more-link|case-kind)(?:\s[^"]*)?"[^>]*)>([\s\S]*?)<\/\1>/g;
const AFTER_H2 = /(<(?:div class="sec-head"><div>|section class="cta-band">\s*<div>)<h2[^>]*>[\s\S]*?<\/h2><p>)([\s\S]*?)(<\/p>)/g;

export function apply(html) {
  const a = html.indexOf('<body'); if (a < 0) return html;
  let body = strip(html.slice(a));
  /* script・style・pre・code の中は触らない */
  const keep = [];
  body = body.replace(/<(script|style|pre|code|svg)\b[\s\S]*?<\/\1>/g, (m) => { keep.push(m); return `\u0000${keep.length - 1}\u0000`; });
  body = body.replace(TAGS, (m, tag, attr, x) => `<${tag}${attr || ''}>${inner(x)}</${tag}>`);
  body = body.replace(CLS, (m, tag, attr, x) => `<${tag}${attr}>${inner(strip(x))}</${tag}>`);
  body = body.replace(AFTER_H2, (m, pre, x, post) => pre + inner(strip(x)) + post);
  body = body.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i]);
  return html.slice(0, a) + body;
}
