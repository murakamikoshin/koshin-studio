/* ベストアンサーを当てろ！
   問題は q1.js / q2.js。番号（並び順）がそのまま問題の番号なので、足すときは最後に足す。 */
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
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hash(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
function dayNo(key) { const [y, m, d] = key.split('-').map(Number); const [y0, m0, d0] = FIRST_DAY.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y0, m0 - 1, d0)) / 864e5) + 1; }
const ago = (m) => m < 60 ? `${m}分後` : `${Math.floor(m / 60)}時間後`;
const COLORS = ['#2f6bff', '#e8472b', '#1f9d6b', '#8a4fd6', '#d98a00', '#0c8fa8', '#c2407a', '#4a5a7a'];
function avatar(el, name) { el.textContent = name.trim().charAt(0); el.style.background = COLORS[hash(name) % COLORS.length]; }

/* ---------- 記録 ---------- */
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
let S = Object.assign({ daily: {}, best: 0, total: 0, correct: 0, muted: false }, load());
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 保存できない環境でも遊べる */ } }

/* ---------- 音 ---------- */
let ac = null;
function tone(seq) {
  if (S.muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    let t = ac.currentTime + 0.01;
    for (const [f, d, type = 'triangle', v = 0.18] of seq) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.start(t); o.stop(t + d + 0.02); t += d * 0.8;
    }
  } catch { /* 音が出なくても遊べる */ }
}
const SND = {
  tap: () => tone([[660, 0.06, 'sine', 0.08]]),
  ok: () => tone([[784, 0.12], [988, 0.12], [1319, 0.3]]),
  ng: () => tone([[220, 0.18, 'square', 0.08], [185, 0.3, 'square', 0.08]]),
  stamp: () => tone([[120, 0.12, 'sine', 0.3]]),
};

/* ---------- 画面 ---------- */
function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  window.scrollTo(0, 0);
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1800); }

/* ---------- 遊び ---------- */
let run = null; // { mode, ids, i, results:[{id,pick,ok}], choice }

function dailyIds(key) {
  const perm = shuffle(QS.map((_, i) => i), rng(20261214));
  const n = dayNo(key) - 1;
  const out = [];
  for (let k = 0; k < DAILY_N; k++) out.push(perm[(((n * DAILY_N + k) % perm.length) + perm.length) % perm.length]);
  return out;
}
function order(id) { return shuffle([0, 1, 2, 3], rng(id * 7919 + 13)); }

function startDaily() {
  const key = today();
  const rec = S.daily[key];
  if (rec && rec.done) return showResult({ mode: 'daily', key, ids: rec.ids, results: rec.results });
  const ids = dailyIds(key);
  run = { mode: 'daily', key, ids, i: rec ? rec.results.length : 0, results: rec ? rec.results : [] };
  $('mode-name').textContent = `今日の5問 第${dayNo(key)}回`;
  show('s-play'); render();
}
function startEndless() {
  const ids = shuffle(QS.map((_, i) => i), rng((Math.random() * 2 ** 32) >>> 0));
  run = { mode: 'endless', ids, i: 0, results: [] };
  $('mode-name').textContent = 'エンドレス';
  show('s-play'); render();
}

function render() {
  const id = run.ids[run.i], q = QS[id];
  run.choice = null; run.locked = false;
  $('progress').textContent = run.mode === 'daily' ? `${run.i + 1} / ${run.ids.length}` : `${run.i} 問連続正解中`;
  avatar($('q-av'), q.u); $('q-name').textContent = q.u; $('q-cat').textContent = q.c;
  $('q-text').textContent = q.q;
  $('q-hosoku').hidden = !q.s; $('q-hosoku').textContent = q.s || '';
  const list = $('answers'); list.className = 'answers'; list.innerHTML = '';
  order(id).forEach((ai, n) => {
    const [name, min, text] = q.a[ai];
    const li = document.createElement('li');
    li.innerHTML = `<button class="ans" type="button" data-ai="${ai}" style="animation-delay:${0.06 * n + 0.1}s" aria-pressed="false">
      <div class="ah"><span class="radio"></span><span class="an">${esc(name)}さん</span><span class="at"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>質問の${ago(min)}</span></div>
      <p>${esc(text)}</p></button>`;
    list.appendChild(li);
  });
  $('reveal').hidden = true; $('dock').hidden = false; $('b-decide').disabled = true;
  document.querySelector('.ahint').hidden = false;
  window.scrollTo(0, 0);
}

function pick(btn) {
  if (!run || run.locked) return;
  for (const b of document.querySelectorAll('.ans')) { b.classList.toggle('sel', b === btn); b.setAttribute('aria-pressed', b === btn); }
  run.choice = Number(btn.dataset.ai);
  $('b-decide').disabled = false;
  SND.tap();
}

function decide() {
  if (!run || run.choice == null || run.locked) return;
  run.locked = true;
  const id = run.ids[run.i], q = QS[id], ok = run.choice === q.ba;
  run.results.push({ id, pick: run.choice, ok });
  S.total++; if (ok) S.correct++;
  if (run.mode === 'daily') S.daily[run.key] = { ids: run.ids, results: run.results, done: run.results.length >= run.ids.length };
  if (run.mode === 'endless' && ok) S.best = Math.max(S.best, run.results.length);
  save();

  const list = $('answers'); list.classList.add('done');
  document.querySelector('.ahint').hidden = true;
  for (const b of list.querySelectorAll('.ans')) {
    const ai = Number(b.dataset.ai);
    b.classList.remove('sel');
    if (ai === run.choice) { b.insertAdjacentHTML('beforeend', '<span class="mine">あなたの答え</span>'); if (!ok) b.classList.add('picked-wrong'); }
    if (ai === q.ba) { b.classList.add('is-ba'); setTimeout(() => { b.insertAdjacentHTML('beforeend', '<span class="stamp"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>ベストアンサー</span>'); SND.stamp(); }, 260); }
  }
  const v = $('verdict');
  v.className = 'verdict ' + (ok ? 'ok' : 'ng');
  v.innerHTML = ok ? '正解！<small>質問者の気持ち、読めてます</small>' : 'ハズレ<small>選ばれたのは、こっちでした</small>';
  avatar($('t-av'), q.u); $('t-text').textContent = q.t; $('h-text').textContent = q.h;
  const last = run.mode === 'daily' ? run.i + 1 >= run.ids.length : (!ok || run.i + 1 >= run.ids.length);
  $('b-next').textContent = last ? '結果を見る' : '次の質問へ';
  $('dock').hidden = true;
  setTimeout(() => { $('reveal').hidden = false; (ok ? SND.ok : SND.ng)(); $('reveal').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 520);
  if (run.mode === 'endless') $('progress').textContent = ok ? `${run.results.length} 問連続正解中` : `${run.results.length - 1} 問連続正解`;
}

function next() {
  const ok = run.results[run.results.length - 1].ok;
  run.i++;
  if (run.mode === 'daily' && run.i >= run.ids.length) return showResult(run);
  if (run.mode === 'endless' && (!ok || run.i >= run.ids.length)) return showResult(run);
  render();
}

/* ---------- 結果 ---------- */
const RANKS = [
  ['空気が読めない人', '正しさだけでは、ベストアンサーは取れない。'],
  ['通りすがりの回答者', '惜しい。質問の最後の一文に、本音が出ています。'],
  ['ふつうの回答者', '半分は読めている。補足を書いた理由を考えてみよう。'],
  ['知恵袋の常連', 'かなり読めている。あとは「聞きたい答え」を見抜くだけ。'],
  ['ベストアンサー請負人', 'ほぼ完璧。質問者の気持ちが手に取るようにわかる。'],
  ['質問者の心が読める人', '全問正解。もはや質問者本人。'],
];
function endlessRank(n) {
  if (n >= 30) return ['伝説の回答者', '30問以上連続。質問を見るだけで答えがわかる域。'];
  if (n >= 15) return ['ベストアンサー請負人', '15問以上連続。ほとんどの質問者の本音が見えている。'];
  if (n >= 8) return ['知恵袋の常連', '8問以上連続。質問の癖がわかってきた。'];
  if (n >= 3) return ['ふつうの回答者', '3問以上連続。ここからが本番。'];
  return ['通りすがりの回答者', '正しい答えより、聞きたい答えを探してみよう。'];
}
let last = null;
function showResult(r) {
  last = r;
  const score = r.results.filter((x) => x.ok).length;
  const daily = r.mode === 'daily';
  const streak = daily ? score : r.results.filter((x) => x.ok).length;
  const [rank, d] = daily ? RANKS[score] : endlessRank(streak);
  $('r-kicker').textContent = daily ? `今日の5問 第${dayNo(r.key)}回` : 'エンドレス';
  $('r-score').textContent = daily ? score : streak;
  $('r-of').textContent = daily ? `/${r.results.length}` : '問連続';
  $('r-rank').textContent = rank; $('r-rank-d').textContent = d;
  $('r-dots').innerHTML = daily ? r.results.map((x) => `<span class="${x.ok ? 'o' : 'x'}"></span>`).join('') : '';
  $('r-tomorrow').textContent = daily ? '次の5問は、明日の0時に入れ替わります。' : (S.best ? `自己ベスト：${S.best}問連続` : '');
  $('b-review').hidden = !r.results.length;
  show('s-result');
}
function shareText() {
  const r = last, score = r.results.filter((x) => x.ok).length;
  if (r.mode === 'daily') {
    return `ベストアンサーを当てろ！ 第${dayNo(r.key)}回\n${r.results.map((x) => (x.ok ? '●' : '○')).join('')} ${score}/${r.results.length}\n${RANKS[score][0]}\n${TAG}\n${URL_SELF}`;
  }
  return `ベストアンサーを当てろ！ エンドレス\n${score}問連続正解\n${endlessRank(score)[0]}\n${TAG}\n${URL_SELF}`;
}
async function copy() {
  try { await navigator.clipboard.writeText(shareText()); toast('コピーしました'); }
  catch { toast('コピーできませんでした'); }
}
function review() {
  $('review-list').innerHTML = last.results.map((x, n) => {
    const q = QS[x.id];
    return `<li><div class="rm"><span class="${x.ok ? 'o' : 'x'}">${x.ok ? '正解' : 'ハズレ'}</span><span>${n + 1}問目・${esc(q.c)}</span></div>
      <p class="rq">${esc(q.q)}</p>
      <p class="rb">ベストアンサー：${esc(q.a[q.ba][2])}</p>
      <p class="rh">${esc(q.h)}</p></li>`;
  }).join('');
  show('s-review');
}

/* ---------- タイトル ---------- */
function title() {
  const rec = S.daily[today()];
  $('daily-sub').textContent = rec && rec.done ? `今日は ${rec.results.filter((x) => x.ok).length}/5 でした（結果を見る）` : rec ? `つづきから（${rec.results.length}/5）` : `第${dayNo(today())}回・毎日0時に入れ替わり`;
  $('endless-sub').textContent = S.best ? `自己ベスト ${S.best}問連続` : '1問まちがえたら終わり';
  const rate = S.total ? Math.round((S.correct / S.total) * 100) : null;
  $('mystats').innerHTML = S.total ? `<div><dt>答えた数</dt><dd>${S.total}</dd></div><div><dt>正解率</dt><dd>${rate}%</dd></div><div><dt>最高連続</dt><dd>${S.best}</dd></div>` : '';
  show('s-title');
}

/* ---------- つなぐ ---------- */
function soundIcon() { $('ic-sound').classList.toggle('muted', S.muted); $('b-sound').setAttribute('aria-label', S.muted ? '音を出す' : '音を消す'); }
$('b-daily').onclick = () => { SND.tap(); startDaily(); };
$('b-endless').onclick = () => { SND.tap(); startEndless(); };
$('b-howto').onclick = () => ($('m-howto').hidden = false);
$('m-howto').addEventListener('click', (e) => { if (e.target === e.currentTarget || e.target.matches('[data-close]')) $('m-howto').hidden = true; });
$('answers').addEventListener('click', (e) => { const b = e.target.closest('.ans'); if (b) pick(b); });
$('b-decide').onclick = decide;
$('b-next').onclick = () => { SND.tap(); next(); };
$('b-quit').onclick = () => { run = null; title(); };
$('b-sound').onclick = () => { S.muted = !S.muted; save(); soundIcon(); };
$('b-share').onclick = () => { window.open('https://x.com/intent/post?text=' + encodeURIComponent(shareText()), '_blank', 'noopener'); };
$('b-copy').onclick = copy;
$('b-review').onclick = review;
$('b-review-back').onclick = () => show('s-result');
$('b-home').onclick = title;
document.addEventListener('keydown', (e) => {
  if ($('s-play').hidden) return;
  if (/^[1-4]$/.test(e.key) && !$('answers').classList.contains('done')) { const b = $('answers').querySelectorAll('.ans')[Number(e.key) - 1]; if (b) pick(b); }
  if (e.key === 'Enter') { if (!$('reveal').hidden) next(); else if (run && run.choice != null) decide(); }
});
soundIcon();
title();

/* 検査用：どの問題があるか外から数えられるように */
window.__BA = { count: QS.length, dailyIds, today };
