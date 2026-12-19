/* 作品ページ（/works/<名前>/ と /en/works/<名前>/）を、LP の形で書き出す。

       node tools/works-lp.mjs            # data/lp/*.json を全部
       node tools/works-lp.mjs danmaku-maker

   元は data/lp/<名前>.json（ja と en）。組み方の決まりは
   .claude/skills/koshinstudio-design/SKILL.md の 4 章。
   <head> は今のページのものをそのまま使い、title と description だけ入れ替える
   （canonical・og・構造化データは build.mjs が入れ直す）。
   新しい作品は、head と脚を同じ言語の別の作品ページから借りる。
   書き出したら node build.mjs で仕上げる。
*/
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const only = process.argv[2];
const files = readdirSync(ROOT + '/data/lp').filter((f) => f.endsWith('.json') && (!only || f === only + '.json'));

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ico = (n) => `<svg class="ico" data-ico="${n}"></svg>`;

/* 画像。拡張子なしの道に .webp と .jpg を付ける */
const pic = (im, eager) => `<picture><source srcset="${im.src}.webp" type="image/webp"><img src="${im.src}.jpg" alt="${attr(im.alt)}" width="${im.w}" height="${im.h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>`;

const btn = (b) => {
  const cls = b.primary ? 'btn' : 'btn ghost';
  const play = b.play ? ` data-play="${b.play}"` : '';
  const ext = /^https?:/.test(b.href) ? ' rel="noopener"' : '';
  return `<a class="${cls}"${play} href="${attr(b.href)}"${ext}>${b.icon ? ico(b.icon) : ''}${b.label}</a>`;
};

/* 一言の節。配列の要素が 1 語、"\n" で改行 */
const tagline = (words, label, sep = '') => `<section class="tagline-reveal" aria-label="${attr(label)}"><div class="narrow">
    <p>${words.map((w) => w === '\n' ? '<br>' : `<span class="w">${w}</span>`).join(sep).replace(/ ?<br> ?/g, '<br>')}</p>
  </div></section>`;

function body(d, lang, slug) {
  const en = lang === 'en';
  const T = en
    ? { home: '/en/', works: '/en/works/', where: 'Breadcrumb', feats: 'What makes it different', how: 'How to play', faq: 'FAQ', tag: 'In one line' }
    : { home: '/', works: '/works/', where: '現在地', feats: '特徴', how: '遊び方', faq: 'よくある質問', tag: 'ひとこと' };
  const out = [];
  out.push(`  <nav class="crumbs" aria-label="${T.where}"><a href="${T.home}">Koshin Studio</a><i aria-hidden="true">›</i><a href="${T.works}">Works</a><i aria-hidden="true">›</i><span aria-current="page">${d.name}</span></nav>`);
  /* 最初の画面 */
  out.push(`  <section class="lp-hero">
    <div>
      <h1>${d.name}</h1>
      <p class="lead">${d.lead}</p>
      <div class="lp-cta">${d.cta.map(btn).join('')}</div>
      ${d.proof ? `<p class="lp-proof">${ico(d.proofIcon || 'seal-check')}${d.proof}</p>` : ''}
    </div>
    <div class="lp-media ${d.media.type}">${d.media.imgs.map((im, i) => pic(im, i === 0)).join('')}</div>
  </section>`);
  if (d.stats && d.stats.length) out.push(`  <div class="lp-stats rv">${d.stats.map((s) => `<div><b>${s.n}</b><span>${s.label}</span></div>`).join('')}</div>`);
  /* どんなゲームか（問題 → 解決） */
  out.push(`  <section class="lp-sec narrow">
    <h2 class="rv">${d.about.h}</h2>
${d.about.p.map((p) => `    <p class="rv">${p}</p>`).join('\n')}
  </section>`);
  /* 特徴 */
  out.push(`  <section class="lp-sec">
    <h2 class="rv">${d.featsH || T.feats}</h2>
    <ul class="feat-grid">
${d.feats.map((f) => `      <li class="feat rv">${ico(f.icon)}<h3>${f.h}</h3><p>${f.p}</p></li>`).join('\n')}
    </ul>
  </section>`);
  out.push('  ' + tagline(d.tagline, T.tag, en ? ' ' : ''));
  /* 遊び方 */
  out.push(`  <section class="lp-sec">
    <h2 class="rv">${d.stepsH || T.how}</h2>
    <ol class="lp-steps">
${d.steps.map((s, i) => `      <li class="rv"><span class="n" aria-hidden="true">${i + 1}</span><h3>${s.h}</h3><p>${s.p}</p></li>`).join('\n')}
    </ol>
  </section>`);
  /* そのほかの節（料金・モード・作りなど）。本文は HTML のまま */
  for (const x of d.sections || []) {
    out.push(`  <section class="lp-sec narrow${x.id ? '" id="' + x.id : ''}">
    <h2 class="rv">${x.h}</h2>
${x.html.map((h) => '    ' + h).join('\n')}
  </section>`);
  }
  /* よくある質問（構造化データは build.mjs が、この details から作る） */
  out.push(`  <section class="lp-sec">
    <h2 class="rv">${T.faq}</h2>
    <div class="faq">
${d.faq.map((f) => `      <details class="rv"><summary>${f.q}${ico('plus')}</summary><div class="a">${(Array.isArray(f.a) ? f.a : [f.a]).map((a) => `<p>${a}</p>`).join('')}</div></details>`).join('\n')}
    </div>
  </section>`);
  if (d.notes && d.notes.length) out.push(`  <section class="lp-sec narrow">
${d.notes.map((n) => `    <p class="note rv">${n}</p>`).join('\n')}
  </section>`);
  /* 最後のボタン（最初の画面と同じ） */
  out.push(`  <section class="lp-final rv">
    <h2>${d.final.h}</h2>
    <p>${d.final.p}</p>
    <div class="lp-cta">${d.cta.map(btn).join('')}</div>
  </section>`);
  out.push(`  <div class="lp-foot narrow"><div class="rule"></div></div>`);
  return out.join('\n\n');
}

for (const f of files) {
  const slug = f.replace(/\.json$/, '');
  const data = JSON.parse(readFileSync(ROOT + '/data/lp/' + f, 'utf8'));
  for (const lang of ['ja', 'en']) {
    const d = data[lang];
    if (!d) continue;
    const path = ROOT + (lang === 'en' ? '/en' : '') + '/works/' + slug + '/index.html';
    const donor = lang === 'en' ? ROOT + '/en/works/danmaku-maker/index.html' : ROOT + '/works/danmaku-maker/index.html';
    const src = readFileSync(existsSync(path) ? path : donor, 'utf8');
    let head = src.slice(0, src.indexOf('<body'));
    const foot = src.slice(src.indexOf('<footer class="site">'));
    /* title と description（og も）を入れ替える */
    head = head.replace(/<title>[\s\S]*?<\/title>/, `<title>${d.title}</title>`)
      .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${attr(d.description)}">`)
      .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${attr(d.title)}">`)
      .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${attr(d.description)}">`);
    if (!existsSync(path)) {
      /* 借りた head から、借り元の頁だけのもの（構造化データ・canonical など。build が入れ直す）を外す */
      head = head.replace(/<link rel="canonical"[\s\S]*?(?=<\/head>)/, '');
    }
    const html = head + `<body class="article doc lp">
<canvas id="motes"></canvas>

<header class="site"><div class="wrap">
  <a class="logo" href="${lang === 'en' ? '/en/' : '/'}"><img class="logo-mark" src="/favicon.svg" alt="" width="28" height="28">Koshin Studio</a>
  <nav></nav>
</div></header>

<main><div class="wrap">
${body(d, lang, slug)}
</div></main>

` + foot;
    mkdirSync(path.replace(/\/index\.html$/, ''), { recursive: true });
    writeFileSync(path, html);
    console.log('wrote', path.slice(ROOT.length));
  }
}
