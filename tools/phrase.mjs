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
  return out;
}

/* 要素の中身（タグ混じり）の、文字の所だけに切れ目を入れる */
function inner(html) {
  return html.split(/(<[^>]+>|&[a-zA-Z#0-9]+;|\u0000\d+\u0000)/).map((t) => {
    if (!t || t[0] === '<' || t[0] === '&' || t[0] === '\u0000' || !JA.test(t)) return t;
    return phrases(t).join(MARK);
  }).join('');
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
