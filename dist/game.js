/* ベストアンサーを当てろ！
   問題は q1.js / q2.js / q3.js。番号（並び順）がそのまま問題の番号なので、足すときは最後に足す。 */
import { Q1 } from './q1.js';
import { Q2 } from './q2.js';
import { Q3 } from './q3.js';

const QS = [...Q1, ...Q2, ...Q3];
const URL_SELF = 'https://koshinstudio.com/play/best-answer/';
const TAG = '#ベストアンサーを当てろ';
const FIRST_DAY = '2026-12-14';
const DAILY_N = 5;
const KEY = 'ba-ateru-v1';

/* ---------- 小道具 ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
function dayNo(key) { const [y, m, d] = key.split('-').map(Number); const [y0, m0, d0] = FIRST_DAY.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y0, m0 - 1, d0)) / 864e5) + 1; }
function dateJa(key) { const [y, m, d] = key.split('-').map(Number); const w = '日月火水木金土'[new Date(y, m - 1, d).getDay()]; return `${m}月${d}日（${w}）`; }
const ago = (m) => (m < 60 ? `${m}分後` : `${Math.floor(m / 60)}時間後`);
/* 人の色。紺の上でも白の上でも沈まない、落ち着いた中間色だけ */
const COLORS = ['#3b6fd8', '#c2553a', '#2f8a63', '#7a55c4', '#b5822a', '#2a8aa0', '#b4467a', '#55657f'];
function avatar(el, name) { el.textContent = name.trim().charAt(0); el.style.background = COLORS[hash(name) % COLORS.length]; }
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* なくてよい */ } };

/* ---------- 記録 ---------- */
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
let S = Object.assign({ daily: {}, best: 0, total: 0, correct: 0, muted: false }, load());
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 保存できない環境でも遊べる */ } }

/* ---------- 音 ----------
   録音は使わず、その場で組む。紙・蛍光ペン・判子・木琴の4種類だけで、全部の音を作る。
   木琴は倍音を3つ重ねて、短い残響を足す（電子音のピコピコにしない） */
const AU = { ctx: null };
function au() {
  if (S.muted) return null;
  try {
    if (!AU.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      const ctx = new C();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      const master = ctx.createGain(); master.gain.value = 0.9;
      master.connect(comp); comp.connect(ctx.destination);
      /* 残響：雑音を減衰させた短い部屋鳴り */
      const len = Math.floor(ctx.sampleRate * 1.3), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      const rev = ctx.createConvolver(); rev.buffer = ir;
      const wet = ctx.createGain(); wet.gain.value = 0.22; rev.connect(wet); wet.connect(master);
      const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      Object.assign(AU, { ctx, master, rev, noise: nb });
    }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
    return AU.ctx;
  } catch { return null; }
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function noise(ctx, t, dur, setup, peak, a = 0.004, send = 0) {
  const s = ctx.createBufferSource(); s.buffer = AU.noise;
  const f = ctx.createBiquadFilter(); setup(f, t);
  const g = ctx.createGain(); env(g, t, a, peak, dur);
  s.connect(f); f.connect(g); g.connect(AU.master);
  if (send) { const w = ctx.createGain(); w.gain.value = send; g.connect(w); w.connect(AU.rev); }
  s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.05);
}
function mallet(ctx, t, freq, peak = 0.2, dec = 0.9) {
  /* 木琴：基音・約4倍・約10倍。高い倍音ほど早く消える */
  for (const [mul, gmul, dmul] of [[1, 1, 1], [3.93, 0.32, 0.28], [9.8, 0.1, 0.1]]) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * mul;
    const g = ctx.createGain(); env(g, t, 0.003, peak * gmul, dec * dmul);
    o.connect(g); g.connect(AU.master);
    const w = ctx.createGain(); w.gain.value = 0.55; g.connect(w); w.connect(AU.rev);
    o.start(t); o.stop(t + dec * dmul + 0.1);
  }
}
const SND = {
  /* 紙をめくる */
  page() { const c = au(); if (!c) return; const t = c.currentTime + 0.01;
    noise(c, t, 0.26, (f, t0) => { f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(700, t0); f.frequency.exponentialRampToValueAtTime(3200, t0 + 0.24); }, 0.07, 0.06); },
  /* 指で紙に触れる */
  tap() { const c = au(); if (!c) return; const t = c.currentTime + 0.005;
    noise(c, t, 0.035, (f) => { f.type = 'highpass'; f.frequency.value = 3800; }, 0.06, 0.002);
    mallet(c, t, 1760, 0.035, 0.12); },
  /* 蛍光ペンを引く：キュッ */
  marker(len = 0.34) { const c = au(); if (!c) return; const t = c.currentTime + 0.01;
    noise(c, t, len, (f, t0) => { f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(1900, t0); f.frequency.linearRampToValueAtTime(3100, t0 + len); }, 0.09, 0.03, 0.05);
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(2300, t); o.frequency.linearRampToValueAtTime(2900, t + len);
    const g = c.createGain(); env(g, t, 0.03, 0.012, len); o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + len + 0.1); },
  /* 決定：机に判子を置くような、低いトン */
  decide() { const c = au(); if (!c) return; const t = c.currentTime + 0.005;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.14);
    const g = c.createGain(); env(g, t, 0.004, 0.55, 0.2); o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + 0.3);
    noise(c, t, 0.05, (f) => { f.type = 'lowpass'; f.frequency.value = 1200; }, 0.12); },
  ok() { const c = au(); if (!c) return; const t = c.currentTime + 0.02;
    [784, 1047, 1319, 1568].forEach((f, i) => mallet(c, t + i * 0.075, f, 0.2, 1.1)); },
  ng() { const c = au(); if (!c) return; const t = c.currentTime + 0.02;
    mallet(c, t, 392, 0.2, 0.7); mallet(c, t + 0.16, 311, 0.2, 1.0); },
  result(score, of) { const c = au(); if (!c) return; const t = c.currentTime + 0.05;
    const notes = score === of ? [523, 659, 784, 1047, 1319, 1568] : score >= of / 2 ? [523, 659, 784, 1047] : [392, 494, 587];
    notes.forEach((f, i) => mallet(c, t + i * 0.09, f, 0.18, 1.3)); },
};

/* ---------- 画面 ---------- */
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  const el = $(id); el.classList.remove('enter'); void el.offsetWidth; if (!reduced) el.classList.add('enter');
  window.scrollTo(0, 0);
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1800); }

/* ---------- 遊び ---------- */
let run = null;

function dailyIds(key) {
  const perm = shuffle(QS.map((_, i) => i), rng(20261214));
  const n = dayNo(key) - 1, out = [];
  for (let k = 0; k < DAILY_N; k++) out.push(perm[(((n * DAILY_N + k) % perm.length) + perm.length) % perm.length]);
  return out;
}
function order(id) { return shuffle([0, 1, 2, 3], rng(id * 7919 + 13)); }

function startDaily() {
  const key = today(), rec = S.daily[key];
  if (rec && rec.done) return showResult({ mode: 'daily', key, ids: rec.ids, results: rec.results }, false);
  run = { mode: 'daily', key, ids: dailyIds(key), i: rec ? rec.results.length : 0, results: rec ? rec.results.slice() : [] };
  $('mode-name').textContent = `今日の5問　第${dayNo(key)}回`;
  show('s-play'); render();
}
function startEndless() {
  run = { mode: 'endless', ids: shuffle(QS.map((_, i) => i), rng((Math.random() * 2 ** 32) >>> 0)), i: 0, results: [] };
  $('mode-name').textContent = 'エンドレス';
  show('s-play'); render();
}

function steps() {
  if (run.mode !== 'daily') { $('steps').innerHTML = ''; $('progress').textContent = `${run.results.filter((x) => x.ok).length}問連続正解中`; return; }
  $('steps').innerHTML = run.ids.map((_, k) => { const r = run.results[k]; return `<i class="${r ? (r.ok ? 'o' : 'x') : k === run.i ? 'now' : ''}"></i>`; }).join('');
  $('progress').textContent = `${Math.min(run.i + 1, run.ids.length)}問目 / ${run.ids.length}問`;
}

function render() {
  const id = run.ids[run.i], q = QS[id];
  run.choice = null; run.locked = false;
  steps();
  avatar($('q-av'), q.u); $('q-name').textContent = q.u; $('q-cat').textContent = q.c;
  $('q-text').textContent = q.q;
  $('q-hosoku').hidden = !q.s; $('q-hosoku-t').textContent = q.s || '';
  const list = $('answers'); list.className = 'answers'; list.innerHTML = '';
  for (const ai of order(id)) {
    const [name, min, text] = q.a[ai];
    const li = document.createElement('li');
    li.innerHTML = `<button class="ans" type="button" data-ai="${ai}" aria-pressed="false">
      <span class="av sm"></span>
      <span class="body"><span class="meta"><span class="an">${esc(name)}さん</span><span class="at">質問の${ago(min)}</span><span class="badge" aria-hidden="true"></span></span>
      <span class="tx"><span class="mk">${esc(text)}</span></span></span></button>`;
    list.appendChild(li);
    avatar(li.querySelector('.av'), name);
  }
  $('th-h').textContent = '回答 4件　ベストアンサーだと思うものを選んでください';
  $('reveal').hidden = true; $('dock').hidden = false; $('b-decide').disabled = true;
  const post = $('post'); post.classList.remove('enter'); void post.offsetWidth; if (!reduced) post.classList.add('enter');
  window.scrollTo(0, 0);
}

function pick(btn) {
  if (!run || run.locked) return;
  for (const b of document.querySelectorAll('.ans')) {
    const on = b === btn, mk = b.querySelector('.mk');
    b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on);
    mk.classList.toggle('mk-b', on); mk.classList.toggle('on', on);
  }
  if (run.choice !== Number(btn.dataset.ai)) { SND.marker(0.22); buzz(8); }
  run.choice = Number(btn.dataset.ai);
  $('b-decide').disabled = false;
}

async function decide() {
  if (!run || run.choice == null || run.locked) return;
  run.locked = true;
  const id = run.ids[run.i], q = QS[id], ok = run.choice === q.ba;
  run.results.push({ id, pick: run.choice, ok });
  S.total++; if (ok) S.correct++;
  if (run.mode === 'daily') S.daily[run.key] = { ids: run.ids, results: run.results, done: run.results.length >= run.ids.length };
  if (run.mode === 'endless' && ok) S.best = Math.max(S.best, run.results.length);
  save();

  SND.decide(); buzz(14);
  $('dock').hidden = true;
  const list = $('answers'); list.classList.add('done');
  const btns = [...list.querySelectorAll('.ans')];
  const mine = btns.find((b) => Number(b.dataset.ai) === run.choice);
  const ba = btns.find((b) => Number(b.dataset.ai) === q.ba);
  for (const b of btns) { b.classList.remove('sel'); const m = b.querySelector('.mk'); m.classList.remove('on', 'mk-b'); }
  mine.classList.add('is-you');
  await wait(380);
  if (!ok) {
    /* はずれ：自分の答えにピンク、少し置いて本当のベストアンサーに黄色 */
    const m = mine.querySelector('.mk'); m.classList.add('mk-p', 'on');
    const bd = mine.querySelector('.badge'); bd.textContent = 'あなたの答え'; bd.className = 'badge you show';
    SND.marker(0.26);
    await wait(650);
  }
  ba.classList.add('is-ba');
  ba.querySelector('.mk').classList.add('mk-y', 'on');
  const bb = ba.querySelector('.badge'); bb.textContent = 'ベストアンサー'; bb.className = 'badge ba show';
  SND.marker(0.4); buzz([10, 40, 10]);
  if (!reduced) ba.scrollIntoView({ behavior: 'smooth', block: 'center' });
  await wait(520);
  (ok ? SND.ok : SND.ng)();

  $('th-h').textContent = ok ? '回答 4件　あなたの読みどおりでした' : '回答 4件　質問した人が選んだのは、黄色の回答でした';
  $('verdict').innerHTML = ok ? '正解<small>質問した人の気持ちを、読み切りました</small>' : 'はずれ<small>選ばれたのは、別の回答でした</small>';
  avatar($('t-av'), q.u); $('t-name').textContent = `${q.u}からのお礼`; $('t-text').textContent = q.t; $('h-text').textContent = q.h;
  const last = run.mode === 'daily' ? run.i + 1 >= run.ids.length : (!ok || run.i + 1 >= run.ids.length);
  $('b-next-t').textContent = last ? '結果を見る' : '次の質問へ';
  steps();
  if (run.mode === 'endless') $('progress').textContent = ok ? `${run.results.length}問連続正解中` : `${run.results.length - 1}問連続正解で終了`;
  $('reveal').hidden = false;
  await wait(700);
  if (!reduced) $('reveal').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function next() {
  const ok = run.results[run.results.length - 1].ok;
  run.i++;
  if ((run.mode === 'daily' && run.i >= run.ids.length) || (run.mode === 'endless' && (!ok || run.i >= run.ids.length))) return showResult(run, true);
  SND.page(); render();
}

/* ---------- 結果 ---------- */
const RANKS = [
  ['空気が読めない人', '正しさだけでは、ベストアンサーは取れません。質問の最後の一文を、もう一度読んでみてください。'],
  ['通りすがりの回答者', '惜しいところまで来ています。質問した人が、ほんとうは何を言ってほしかったかを考えてみてください。'],
  ['ふつうの回答者', '半分は読めています。わざわざ補足を書いた理由に、答えが隠れていることがあります。'],
  ['知恵袋の常連', 'かなり読めています。あとは「聞きたい答え」と「正しい答え」の違いを見抜くだけです。'],
  ['ベストアンサー請負人', 'ほぼ完璧です。質問した人の気持ちが、手に取るようにわかっています。'],
  ['質問者の心が読める人', '全問正解。もはや質問した本人です。'],
];
function endlessRank(n) {
  if (n >= 30) return ['伝説の回答者', '30問以上続けて当てました。質問を見ただけで、選ばれる回答がわかる域です。'];
  if (n >= 15) return ['ベストアンサー請負人', '15問以上続けて当てました。ほとんどの質問者の本音が見えています。'];
  if (n >= 8) return ['知恵袋の常連', '8問以上続けて当てました。質問の書き方の癖が、わかってきています。'];
  if (n >= 3) return ['ふつうの回答者', '3問以上続けて当てました。ここからが本番です。'];
  return ['通りすがりの回答者', '正しい答えより、聞きたい答えを探してみてください。'];
}
let last = null;
function summary(r) {
  const score = r.results.filter((x) => x.ok).length;
  const daily = r.mode === 'daily';
  const [rank, d] = daily ? RANKS[score] : endlessRank(score);
  return { score, daily, rank, d, of: r.results.length };
}
function showResult(r, fresh) {
  last = r;
  const s = summary(r);
  $('r-kicker').textContent = s.daily ? `今日の5問　第${dayNo(r.key)}回　${dateJa(r.key)}` : 'エンドレス';
  $('r-score').textContent = s.score;
  $('r-of').textContent = s.daily ? `/${s.of}` : '問連続';
  const rk = $('r-rank'); rk.textContent = s.rank; rk.classList.remove('on');
  $('r-rank-d').textContent = s.d;
  $('r-dots').innerHTML = s.daily ? r.results.map((x) => `<i class="${x.ok ? 'o' : ''}"></i>`).join('') : '';
  $('r-tomorrow').textContent = s.daily ? '次の5問は、明日の0時に入れ替わります。' : (S.best ? `自己ベストは${S.best}問連続です。` : '');
  $('b-review').hidden = !r.results.length;
  show('s-result');
  setTimeout(() => { rk.classList.add('on'); if (fresh) { SND.marker(0.36); setTimeout(() => SND.result(s.score, s.daily ? s.of : Math.max(s.score, 1)), 300); } }, 380);
}
function shareText() {
  const s = summary(last);
  if (s.daily) return `ベストアンサーを当てろ！ 第${dayNo(last.key)}回\n${last.results.map((x) => (x.ok ? '■' : '□')).join('')} ${s.score}/${s.of}\n${s.rank}\n${TAG}\n${URL_SELF}`;
  return `ベストアンサーを当てろ！ エンドレス\n${s.score}問連続正解\n${s.rank}\n${TAG}\n${URL_SELF}`;
}
async function copy() {
  try { await navigator.clipboard.writeText(shareText()); toast('コピーしました'); }
  catch { toast('コピーできませんでした。長押しで選んでください'); }
}

/* 結果の画像（1080×1350）。紺の地に、点数と称号と蛍光ペン */
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); }
async function resultImage() {
  const s = summary(last);
  try { await document.fonts.load('900 100px "M PLUS 1"'); await document.fonts.load('700 40px "M PLUS 1"'); } catch { /* 代わりの書体で描く */ }
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), F = '"M PLUS 1","Hiragino Sans",sans-serif';
  g.fillStyle = '#14213d'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#aab6cf'; g.font = `700 36px ${F}`;
  g.fillText(s.daily ? `今日の5問　第${dayNo(last.key)}回　${dateJa(last.key)}` : 'エンドレス', 90, 150);
  g.fillStyle = '#fff'; g.font = `900 64px ${F}`; g.fillText('ベストアンサーを', 90, 270);
  g.font = `900 150px ${F}`; const tw = g.measureText('当てろ').width;
  g.fillStyle = '#ffe14d'; rr(g, 80, 300, tw + 26, 160, [10, 24, 16, 28]);
  g.fillStyle = '#14213d'; g.fillText('当てろ', 93, 438);
  g.fillStyle = '#fff'; g.font = `900 300px ${F}`; g.fillText(String(s.score), 80, 850);
  const sw = g.measureText(String(s.score)).width;
  g.fillStyle = '#aab6cf'; g.font = `900 90px ${F}`; g.fillText(s.daily ? `/${s.of}` : '問連続', 100 + sw, 850);
  g.font = `900 64px ${F}`; const rw = g.measureText(s.rank).width;
  g.fillStyle = '#ffe14d'; rr(g, 80, 905, rw + 30, 92, [8, 18, 12, 20]);
  g.fillStyle = '#14213d'; g.fillText(s.rank, 95, 975);
  if (s.daily) last.results.forEach((x, k) => { g.fillStyle = x.ok ? '#ffe14d' : 'rgba(255,255,255,.2)'; rr(g, 90 + k * 150, 1060, 132, 30, [6, 14, 10, 16]); });
  g.fillStyle = '#aab6cf'; g.font = `700 34px ${F}`; g.fillText('koshinstudio.com/play/best-answer/', 90, 1260);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'best-answer.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: shareText() }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'best-answer.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('画像を保存しました');
}

function review() {
  $('review-list').innerHTML = last.results.map((x, n) => {
    const q = QS[x.id];
    return `<li><p class="rm"><b>${x.ok ? '正解' : 'はずれ'}</b>${n + 1}問目　${esc(q.c)}</p>
      <p class="rq">${esc(q.q)}</p>
      <p class="rb"><span class="mk mk-y on">${esc(q.a[q.ba][2])}</span></p>
      <p class="rh">${esc(q.h)}</p></li>`;
  }).join('');
  show('s-review');
}

/* ---------- タイトル ---------- */
function title() {
  const key = today(), rec = S.daily[key];
  $('t-issue').textContent = `第${dayNo(key)}回　${dateJa(key)}の5問`;
  $('daily-sub').textContent = rec && rec.done ? `今日は${rec.results.filter((x) => x.ok).length}問正解。結果をもう一度見る` : rec ? `つづきから（${rec.results.length}問目まで回答済み）` : 'みんなと同じ5問。毎日0時に入れ替わります';
  $('endless-sub').textContent = S.best ? `自己ベスト${S.best}問連続` : '1問まちがえるまで続きます';
  $('mystats').innerHTML = S.total
    ? `<div><dt>答えた数</dt><dd>${S.total}</dd></div><div><dt>正解率</dt><dd>${Math.round((S.correct / S.total) * 100)}<small>%</small></dd></div><div><dt>最高連続</dt><dd>${S.best}</dd></div>`
    : '';
  $('mystats').hidden = !S.total;
  const mk = $('t-mark'); mk.classList.remove('on');
  show('s-title');
  setTimeout(() => mk.classList.add('on'), reduced ? 0 : 420);
}

/* ---------- つなぐ ---------- */
function soundIcon() { $('ic-sound').classList.toggle('muted', S.muted); $('b-sound').setAttribute('aria-label', S.muted ? '音を出す' : '音を消す'); }
$('b-daily').onclick = () => { SND.page(); startDaily(); };
$('b-endless').onclick = () => { SND.page(); startEndless(); };
$('b-howto').onclick = () => { SND.tap(); $('m-howto').hidden = false; };
$('m-howto').addEventListener('click', (e) => { if (e.target === e.currentTarget || e.target.closest('[data-close]')) { SND.tap(); $('m-howto').hidden = true; } });
$('answers').addEventListener('click', (e) => { const b = e.target.closest('.ans'); if (b) pick(b); });
$('b-decide').onclick = decide;
$('b-next').onclick = next;
$('b-quit').onclick = () => { SND.tap(); run = null; title(); };
$('b-sound').onclick = () => { S.muted = !S.muted; save(); soundIcon(); SND.tap(); };
$('b-share').onclick = () => { SND.tap(); window.open('https://x.com/intent/post?text=' + encodeURIComponent(shareText()), '_blank', 'noopener'); };
$('b-image').onclick = () => { SND.tap(); resultImage(); };
$('b-copy').onclick = () => { SND.tap(); copy(); };
$('b-review').onclick = () => { SND.page(); review(); };
$('b-review-back').onclick = () => { SND.tap(); show('s-result'); $('r-rank').classList.add('on'); };
$('b-home').onclick = () => { SND.tap(); title(); };
document.addEventListener('keydown', (e) => {
  if (!$('m-howto').hidden && e.key === 'Escape') { $('m-howto').hidden = true; return; }
  if ($('s-play').hidden || !run) return;
  if (/^[1-4]$/.test(e.key) && !run.locked) { const b = $('answers').querySelectorAll('.ans')[Number(e.key) - 1]; if (b) pick(b); }
  if (e.key === 'Enter' && !e.target.closest('button')) { if (!$('reveal').hidden) next(); else decide(); }
});
soundIcon();
title();
if (!S.seenHow) { S.seenHow = true; save(); $('m-howto').hidden = false; }

window.__BA = { count: QS.length, dailyIds, today };
