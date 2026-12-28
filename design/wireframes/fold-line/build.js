#!/usr/bin/env node
// Fold a person's line on the family page (backlog "Explore: fold a person's line"; Tony, 28 Dec 2026: "tap Peramachi
// and the children disappear like an accordion"). A 27-person page at 375 true size.
//   F1 (recommended): a small round "−" on the thread line just under the parent's avatar, where the line to the
//      children starts. Folded, the children become one summary row in the Children-row style and the button shows "+".
//   F2 (comparison): a fold chevron on the parent row, beside the row chevron that opens the person.
//   F3 (comparison): automatic fold past 4 children, "Achachen's children (5)", no control.
// Second lines carry the real name first where it differs (real names, option 3, being built): "Monamma · Achachen's wife".
// Reuses ../remove-link/build.js (live avatars, batch 1 kit). One sheet at 1x: png/fold-line-overview.png.
// Usage: node design/wireframes/fold-line/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-fold-line-'));
fs.mkdirSync(pngDir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };
const H = new Function('fs', 'path', 'wf', 'b1dir', 'root', 'tmp', 'read', 'cut',
  cut(read('remove-link/build.js'), '// ---------- live avatars', '// ---------- pages ----------', 'remove-link helpers') +
  '\nreturn { G, K, I, ic, mark, status, topbar, tabs, group, P, Q, sheetCss, pngSize, css, PAGE_CSS };')(
  fs, path, wf, b1dir, root, tmp, read, cut);
const { G, K, I, ic, mark, status, topbar, tabs, group, P, Q, sheetCss, pngSize, css, PAGE_CSS } = H;
Object.assign(G, { Achachen: 'm', Peramachi: 'f', Memachan: 'm', Kunju: 'f', Anu: 'f', Baby: 'f', Thankachan: 'm', Jojy: 'm', Jaya: 'f',
  Kunjumol: 'f', Mathew: 'm', Annie: 'f', Thomas: 'm', Lissy: 'f', Jose: 'm', Mary: 'f', Achu: 'm', Ammu: 'f', Kuttan: 'm', Varghese: 'm', Rosamma: 'f', Biju: 'm', Rosy: 'f' });
I.minus = '<path d="M6 12h12"/>';
const T = (s) => s.replace(/'/g, '’');
const names = (l) => (l.length <= 3 ? (l.length === 1 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`) : `${l[0]}, ${l[1]} and ${l.length - 2} more`);

// ---------- the page ----------
// st: { ach, mem, mat, tho } true = folded; o.flat: 150% and over (no steps, no lines; RULES 5.5); o.ctl: 'f1' | 'f2' | 'f3'
const row = (n, rel, o = {}) => P(n, T(rel), '', { lv: o.flat ? 0 : o.lv, id: o.id, spouse: !o.flat && o.sp, mem: o.mem });
const fold = (at, who, kids, folded) => `<div class="fold" data-at="${at}" role="button" aria-expanded="${!folded}" aria-label="${T(folded ? `Show ${who}'s ${kids.length} children` : `Fold ${who}'s children`)}"><i>${ic(folded ? 'plus' : 'minus')}</i></div>`;
const summary = (id, lv, who, kids, o) => `<div class="fsum${o.ctl === 'f3' ? ' f3' : ''}" id="${id}" style="--lv:${o.flat ? 0 : lv}" role="button" aria-label="${T(`${who}'s children: ${names(kids)}. Show all ${kids.length}`)}"><span class="pc anchor"></span>
  <div class="txt"><div class="k1">${o.ctl === 'f3' ? `${T(who)}’s children <span>(${kids.length})</span>` : `<span>Children:</span> ${names(kids)}`}</div></div>${ic('down', 'chev')}</div>`;
const KIDS = { ach: ['Memachan', 'Baby', 'Joy', 'Jojy', 'Kunjumol'], mem: ['Tony', 'Tina', 'Anu'], mat: ['Thomas', 'Achu', 'Ammu'], tho: ['Jose', 'Mary'] };
const kidsrow = (lv, o) => `<div class="kidsrow" style="--lv:${o.flat ? 0 : lv}"><div class="txt"><div class="k1"><span>Children:</span> Bibin, Binu</div><div class="k2">Puthenpurakkal family</div></div>${ic('chev', 'chev')}</div>`;
// F2: a second chevron on the parent row, which already has one that opens the person.
const f2row = (html, folded) => html.replace('<svg class="ic chev"', `<div class="f2b" role="button">${ic(folded ? 'chev' : 'down')}</div><svg class="ic chev"`);
const familyPage = (st = {}, o = {}) => {
  const out = [], lines = [], folds = [];
  const R = (n, rel, x = {}) => out.push(o.ctl === 'f2' && x.head ? f2row(row(n, rel, { ...x, flat: o.flat }), x.folded) : row(n, rel, { ...x, flat: o.flat }));
  const line = (from, to) => { if (!o.flat) lines.push(`<div class="tl" data-from="${from}" data-to="${to}"></div>`); };
  const auto = (k) => o.ctl === 'f3' && KIDS[k].length > 4; // F3: lines of more than 4 children fold by themselves
  const isF = (k) => (o.ctl === 'f3' ? auto(k) : !!st[k]);
  const btn = (at, who, k) => { if (o.ctl === 'f1') folds.push(fold(at, who, KIDS[k], isF(k))); };
  out.push(Q(T("Add Achachen's father or mother")));
  R('Achachen', 'Varkey · Kokkad family · age 84', { id: 'ach', head: true, folded: isF('ach') });
  R('Peramachi', "Monamma · Achachen's wife · age 80", { id: 'per', sp: 1 }); btn('per', 'Achachen', 'ach');
  if (isF('ach')) { out.push(summary('achs', 1, 'Achachen', KIDS.ach, o)); line('per', 'achs'); }
  else {
    R('Memachan', "James · Achachen's son · age 58", { lv: 1, id: 'mem', head: true, folded: isF('mem') });
    R('Kunju', "Mariamma · Memachan's wife · age 55", { lv: 1, id: 'kun', sp: 1 }); btn('kun', 'Memachan', 'mem');
    if (isF('mem')) { out.push(summary('mems', 2, 'Memachan', KIDS.mem, o)); line('kun', 'mems'); }
    else { R('Tony', "Memachan's son · age 30", { lv: 2 }); R('Tina', "Memachan's daughter · age 27", { lv: 2 }); R('Anu', "Memachan's daughter · age 24", { lv: 2, id: 'anu' }); line('kun', 'anu'); }
    R('Baby', "Elizabeth · Achachen's daughter · age 56", { lv: 1 });
    R('Thankachan', "Baby's husband · from the Puthenpurakkal family", { lv: 1, sp: 1 }); out.push(kidsrow(1, o));
    R('Joy', "Achachen's son · age 52", { lv: 1 }); R('Mini', "Joy's wife", { lv: 1, sp: 1, id: 'mini' });
    R('Rosy', "Joy's daughter · age 26", { lv: 2 }); R('Biju', "Joy's son · age 23", { lv: 2, id: 'biju' }); line('mini', 'biju');
    if (o.ctl === 'f1') folds.push(fold('mini', 'Joy', ['Rosy', 'Biju'], false));
    R('Jojy', "Achachen's son · age 49", { lv: 1 }); R('Jaya', "Jojy's wife", { lv: 1, sp: 1 });
    R('Kunjumol', "Achachen's daughter · age 45", { lv: 1, id: 'kmol' }); line('per', 'kmol');
    out.push(Q(T('Add a child of Achachen'), { lv: o.flat ? 0 : 1 }));
  }
  out.push(Q(T("Add Mathew's father or mother")).replace('class="qadd', 'class="qadd dvf'));
  R('Mathew', 'Kokkad family · age 80', { id: 'mat', head: true, folded: isF('mat') });
  R('Annie', "Mathew's wife · age 76", { id: 'ann', sp: 1 }); btn('ann', 'Mathew', 'mat');
  if (isF('mat')) { out.push(summary('mats', 1, 'Mathew', KIDS.mat, o)); line('ann', 'mats'); }
  else {
    R('Thomas', "Mathew's son · age 50", { lv: 1, head: true, folded: isF('tho') }); R('Lissy', "Thomas's wife", { lv: 1, sp: 1, id: 'lis' }); btn('lis', 'Thomas', 'tho');
    if (isF('tho')) { out.push(summary('thos', 2, 'Thomas', KIDS.tho, o)); line('lis', 'thos'); }
    else { R('Jose', "Thomas's son · age 20", { lv: 2 }); R('Mary', "Thomas's daughter · age 17", { lv: 2, id: 'mary' }); line('lis', 'mary'); }
    R('Achu', "Mathew's son · age 46", { lv: 1 }); R('Ammu', "Mathew's daughter · age 42", { lv: 1, id: 'ammu' }); line('ann', 'ammu');
    out.push(Q(T('Add a child of Mathew'), { lv: o.flat ? 0 : 1 }));
  }
  const nl = `${group('Not linked yet', '3 people')}<p class="meta nlh">Tap a person to link them.</p><div class="rows">${row('Kuttan', 'Kokkad family')}${row('Varghese', 'Kokkad family')}${row('Rosamma', 'from the Chempakamattom family')}</div>`;
  return `${status}${topbar('back').replace('<div class="slot"></div></div>', `<div class="tedit">${ic('edit')}<span>Edit</span></div></div>`)}
<div class="body vs end24"><h1 class="title" style="padding-top:12px">Kokkad family</h1><p class="meta" style="margin-top:4px">27 people</p>
  <div class="group first">Eldest first</div>
  <div class="rows thread m4${o.flat ? ' flt' : ''}">${out.join('')}${lines.join('')}${folds.join('')}</div>
  ${nl}<div class="addsep"></div><div class="rows">${Q('Add someone to this family')}</div>
</div>${tabs()}`;
};

const FCSS = `<style>
.fold{position:absolute;width:48px;height:48px;display:flex;align-items:center;justify-content:center;z-index:3;transform:translate(-50%,-50%)}
.fold i{width:22px;height:22px;border-radius:11px;background:#fff;border:1.5px solid var(--border);display:flex;align-items:center;justify-content:center;color:var(--ink)}
.fold .ic{width:14px;height:14px;stroke-width:2.5}
.fsum{position:relative;display:flex;align-items:center;gap:14px;min-height:48px;padding:4px var(--gutter) 12px calc(var(--gutter) + 62px + var(--lv,0)*var(--step,32px));margin-top:-2px}
.fsum .anchor{position:absolute;left:0;top:calc(50% - 4px);width:1px;height:1px}
.fsum .txt{flex:1;min-width:0}
.fsum .k1{font-size:calc(16px*var(--k));line-height:1.4;font-weight:600;overflow-wrap:anywhere}
.fsum .k1 span{color:var(--muted);font-weight:400}
.fsum .chev{color:var(--border);width:20px;height:20px;flex:none}
.fsum.f3 .k1{font-size:calc(17px*var(--k))}
.kidsrow{padding-left:calc(var(--gutter) + 62px + var(--lv,0)*var(--step,32px))}
.frame.w320 .fsum,.frame.w320 .kidsrow{--step:24px}
.f2b{flex:none;width:48px;height:48px;display:flex;align-items:center;justify-content:center;margin:0 -10px 0 -8px;color:var(--ink);border-radius:8px}
.f2b .ic{width:22px;height:22px}
.flt .fsum{padding-left:calc(var(--gutter) + 62px)}
</style>`;
// Puts each fold button on the line, centred under the parent's avatar, where the line to the children starts.
function placeFolds() {
  document.querySelectorAll('.fold').forEach((f) => {
    const th = f.closest('.thread').getBoundingClientRect();
    const a = document.getElementById(f.dataset.at).querySelector('.av').getBoundingClientRect();
    const x = f.closest('.w320') && !f.closest('.flt') ? a.left + 16 : a.left + a.width / 2;
    Object.assign(f.style, { left: x - th.left + 'px', top: a.bottom + 15 - th.top + 'px' });
  });
}

// ---------- frames ----------
const F = [
  { id: 'open', grp: 'f1', lbl: 'Unfolded', html: familyPage({}, { ctl: 'f1' }), long: true, note: 'A quiet round “−” where each line to children starts. Rows and photos work as today.' },
  { id: 'folded', grp: 'f1', lbl: 'Achachen’s line folded', html: familyPage({ ach: true }, { ctl: 'f1' }), long: true, note: 'Five children and their lines become one row, “Memachan, Baby and 3 more”. The button shows “+”; the button or the row unfolds.' },
  { id: 'nested', grp: 'f1', lbl: 'Nested fold', html: familyPage({ mem: true }, { ctl: 'f1' }), long: true, note: 'Only Memachan’s three are folded, inside Achachen’s open line.' },
  { id: 'w320', grp: 'f1', lbl: '320 px', html: familyPage({ mem: true }, { ctl: 'f1' }), w: 320, scroll: 'mem', at: 60, note: 'Steps of 24; the button stays on the line, 16 in from the avatar edge.' },
  { id: 'big', grp: 'f1', lbl: '200% text', html: familyPage({ mem: true }, { ctl: 'f1', flat: true }), k: 2, scroll: 'mem', at: 24, note: 'No steps or lines at 150% and over; the button stays under the avatar; the summary row wraps.' },
  { id: 'f2', grp: 'f2', lbl: 'F2 · chevron on the row', html: familyPage({ mem: true }, { ctl: 'f2' }), note: 'Two chevrons side by side: one folds, one opens the person. Breaks “no buttons on rows” (5.2).' },
  { id: 'f3', grp: 'f3', lbl: 'F3 · automatic past 4', html: familyPage({}, { ctl: 'f3' }), note: 'No control: lines of 5 or more fold into “Achachen’s children (5)”. Joy’s 2 and Memachan’s 3 never fold.' },
];
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}${FCSS}</head>
<body style="margin:0"><main class="frame tabbed${f.long ? ' long' : ''}${f.w === 320 ? ' w320' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${f.html}</main>
<script>${K.drawLines.toString()}${placeFolds.toString()}</script></body></html>`;

(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of F) {
    await p.setViewportSize({ width: f.w || 375, height: 812 });
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate(([scroll, at]) => {
      drawLines(); placeFolds();
      const vs = document.querySelector('.frame:not(.long) .body.vs');
      if (vs && scroll) { vs.scrollTop += document.getElementById(scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - at; placeFolds(); }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.fold,.fsum,.f2b,.prow,.qadd,.kidsrow,.topbar .slot,.tedit')) { const q = e.getBoundingClientRect(); if (q.height && (q.height < 47.5 || q.width < 47.5)) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`); }
      // A fold button must not cover an avatar or a name.
      for (const fb of fr.querySelectorAll('.fold i')) { const q = fb.getBoundingClientRect(); for (const e of fr.querySelectorAll('.av,.nm,.rel,.k1')) { const s = e.getBoundingClientRect(); if (q.left < s.right - 1 && q.right > s.left + 1 && q.top < s.bottom - 1 && q.bottom > s.top + 1) o.push('fold covers ' + e.className); } }
      return o;
    }, [f.scroll, f.at ?? 120]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
  }
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const fig = (f) => `<figure style="width:${f.w || 375}px"><div class="lbl">${f.lbl}</div><div class="cap">${f.note}</div>
    <div class="shot"><img style="width:${f.w || 375}px" src="file://${path.join(tmp, f.id + '.png')}"></div></figure>`;
  const sr = `<figure style="width:375px"><div class="lbl">Screen readers</div><div class="cap">Heard after the parent’s row, in screen order (4.5).</div>
    <div class="note" style="margin-top:0;font-size:17px">“Fold Achachen’s children”, button, expanded.<br><br>Folded: “Show Achachen’s 5 children”, button, collapsed; then the row: “Achachen’s children: Memachan, Baby and 3 more. Show all 5.”<br><br>Lines and the circle itself are decoration; the button carries the words.</div></figure>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2{margin-top:48px} .pc2{font-size:19px;font-weight:500;margin-top:8px;max-width:2450px} .pc2 b{font-weight:700}</style></head><body>
<header>${logo}<h1>Fold a person’s line on the family page</h1></header>
<p class="idea" style="max-width:2450px">A 27-person page, true size. Tony: “tap Peramachi and the children disappear like an accordion.” Tapping the photo or the row already opens the person, so the fold needs its own place. Sample names; second lines show the real name first where it differs.</p>
<h2><span class="rec" style="margin:0 12px 0 0;font-size:14px;vertical-align:4px">Recommended</span>F1 · a fold button on the line</h2>
<p class="pc2"><b>+</b> Sits where the children hang off the parent, so it reads as “these children”; quiet; rows and photos keep their one job. &nbsp; <b>−</b> One more small control per parent; needs to be learned once (the “+” and the summary row help).</p>
<div class="row">${F.filter((f) => f.grp === 'f1').map(fig).join('')}${sr}</div>
<h2>F2 and F3, for comparison<span>not recommended</span></h2>
<p class="pc2"><b>F2</b> + the familiar file-tree chevron &nbsp; − two chevrons on one row, easy to tap the wrong one. &nbsp;&nbsp; <b>F3</b> + nothing to learn &nbsp; − people can’t choose; big lines are always hidden and small ones never fold.</p>
<div class="row">${F.filter((f) => f.grp !== 'f1').map(fig).join('')}
<div class="note" style="flex:none;width:1520px;margin-top:150px"><b>Recommendation: F1.</b><br><br>
<b>Rules:</b> the row tap still opens the person, and the photo tap is unchanged. The fold is remembered on this phone only. Search still finds folded people, and opening one unfolds their line. A child linked or added to a folded line unfolds it, so the result line points at something visible. At 150% and over, the button stays under the avatar with no line. Only lines with children get a button; married-out children keep today’s Children row.<br><br>
<b>Before building</b> (backlog): time “Find Tina” on a 30-person page in the elder test. If people use Search or open a parent anyway, keep it as a wireframe.</div></div>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'fold-line-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('fold-line-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();
