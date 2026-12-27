#!/usr/bin/env node
// Options for a quieter "Rename" on the family page (Tony: "instead of saying 'Rename' in blue can we use a more subtle
// design pattern?"). Five options, each drawn as the top of the family page at 375, true size, with where it leads.
// The hint "Tap a person to add their relatives." is gone from every frame (being removed from the page).
// Reuses the batch 1 set-up without copying it: the figures, kit, page builders, page CSS and sheet styles are read from
// ../backlog-batch-1/build.js and run here. One sheet: png/rename-options.png (rendered at 1x so it stays under 3000 wide).
// Usage: node design/wireframes/rename-options/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, b1dir = path.join(dir, '../backlog-batch-1'), root = path.join(dir, '../../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-rename-'));
fs.mkdirSync(pngDir, { recursive: true });

// ---------- batch 1: figures, kit, page builders, page CSS (read, not copied) ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };
const FIGS = new Function(cut(b1src, 'const SHOULDERS', '// Round 1, kept only', 'batch 1 figures') + 'return FIGS;')();
const G = { Ouseph: 'm', Mariakutty: 'f', Joy: 'm', Mini: 'f', Tony: 'm', Tina: 'f' };
// The avatar as live (beta-49): the figure on the family tint; the letter for families and no gender.
const AV = (name, tint, cls = '') => (G[name] && !/ family$/.test(name)
  ? `<div class="av ${tint} ${cls}"><svg class="fig" viewBox="0 0 24 24" aria-hidden="true">${FIGS[G[name]]}</svg></div>`
  : `<div class="av ${tint} ${cls}">${name[0]}</div>`);
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- frames ----------', 'batch 1 kit') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, mark, status, topbar, tabs, group, shead, field, Q, rows, addsep, list, main, sheetCss, css, drawLines, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { I, ic, mark, status, topbar, tabs, group, shead, field, Q, rows, addsep, list, main, sheetCss, css, drawLines, pngSize } = K;
// "More": three dots, filled, on the 24 grid (the one new icon; same weight as the others).
I.more = '<circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none"/>';

// ---------- this set's parts ----------
const PAGE_CSS = `<style>
.ibtn{flex:none;width:48px;height:48px;display:flex;align-items:center;justify-content:center;border-radius:8px;color:var(--muted);margin-right:-12px}
.ibtn .ic{width:22px;height:22px}
.ttl{display:flex;align-items:center;gap:4px;margin-top:4px}
.ttl .title{flex:1;min-width:0}
.tname{display:inline-flex;align-items:center;gap:8px;min-height:48px;margin-top:4px}
.tname .ic{width:20px;height:20px;color:var(--muted);flex:none;margin-top:2px}
.fade{position:absolute;left:0;right:0;bottom:0;height:40px;background:linear-gradient(rgba(255,255,255,0),#fff);z-index:2}
.crow .ic{width:22px;height:22px;flex:none;color:var(--muted)}
.crow.rm .t{color:var(--danger);text-decoration:underline;text-underline-offset:3px}
.crow.rm{min-height:56px}
.qadd.ren .pc .ic{width:20px;height:20px}
.gap24{height:24px}
.tedit{color:var(--ink)}
</style>`;
const brand = `<div class="brand">${mark}<span>Veedu</span></div>`;
const BAR = {
  back: topbar('back'),
  edit: `<div class="topbar"><div class="slot">${ic('back')}</div>${brand}<div class="tedit tgt" role="button" aria-label="Edit the Kokkad family">${ic('edit')}<span>Edit</span></div></div>`,
  more: `<div class="topbar"><div class="slot">${ic('back')}</div>${brand}<div class="slot tgt" role="button" aria-label="More for the Kokkad family">${ic('more')}</div></div>`,
};
const H1 = '<h1 class="title" style="padding-top:12px">Kokkad family</h1>';
const COUNT = (extra = '') => `<p class="meta" style="margin-top:4px">12 people${extra}</p>`;
const HEADS = {
  today: H1 + COUNT(' · <a>Rename</a>'),
  plain: H1 + COUNT(),
  r1: `<div class="ttl" style="padding-top:4px"><h1 class="title">Kokkad family</h1><div class="ibtn tgt" role="button" aria-label="Rename the Kokkad family">${ic('edit')}</div></div><p class="meta" style="margin-top:-4px">12 people</p>`,
  r3: `<h1 class="title tname tgt" role="button" aria-label="Rename the Kokkad family"><span>Kokkad family</span>${ic('edit')}</h1><p class="meta" style="margin-top:-4px">12 people</p>`,
};
// The top of the family page: no hint under ELDEST FIRST.
const top = (bar, head) => `${status}${bar}<div class="body vs">${head}<div class="group first">Eldest first</div>${main()}</div><div class="fade"></div>`;
// The foot of the page for R5: the last of NOT LINKED YET, the add row, then the rename row on its own.
const foot = () => `${status}${BAR.back}<div class="body vs end24">
  ${group('Not linked yet', '5 people')}
  ${list([{ p: ['Rosamma', 'from the Chempakamattom family', 'blue'] }, { p: ['Kuttan', 'Kokkad family', 'mint'], dv: 'full' }])}
  ${addsep}${rows(Q('Add someone to this family'))}
  <div class="gap24"></div>${addsep}${rows(Q('Rename the Kokkad family').replace('class="qadd', 'class="qadd ren').replace(I.plus, I.edit))}
</div>${tabs()}`;
const sheetOver = (bar, head, sheet) => `${top(bar, head)}<div class="scrim"></div><div class="sheet"><div class="handle"></div>${sheet}</div><div class="home-ind abs"></div>`;
const renameSheet = `${shead('Rename the family')}${field('What is this family called?', 'Kokkad', { focus: true, top: 8 })}<div class="btn primary" style="margin-top:20px">Save</div>`;
const choiceSheet = (title) => `${shead(title)}<div class="crows" style="margin-top:8px">
  <div class="crow tgt">${ic('edit')}<div class="t">Rename the Kokkad family</div></div>
  <div class="crow rm tgt"><div class="t">Remove the Kokkad family</div></div></div>`;

// ---------- frames ----------
const H = 430; // the top of the page, true width, cropped
const frames = [
  ['today', top(BAR.back, HEADS.today)],
  ['r1', top(BAR.back, HEADS.r1)],
  ['r2', top(BAR.edit, HEADS.plain)],
  ['r3', top(BAR.back, HEADS.r3)],
  ['r4', top(BAR.more, HEADS.plain)],
  ['r5', top(BAR.back, HEADS.plain)],
  ['open-rename', sheetOver(BAR.back, HEADS.plain, renameSheet)],
  ['open-r2', sheetOver(BAR.edit, HEADS.plain, choiceSheet('Edit the Kokkad family'))],
  ['open-r4', sheetOver(BAR.more, HEADS.plain, choiceSheet('Kokkad family'))],
  ['open-r5', foot(), { foot: true }],
].map(([id, html, o = {}]) => ({ id, html, ...o }));
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame${f.foot ? ' tabbed' : ''}" style="height:${H}px">${f.html}</main><script>${drawLines.toString()}</script></body></html>`;

// ---------- sheet copy ----------
const OPTS = [
  { id: 'today', tag: 'before', tagText: 'Today, hint removed', lbl: 'Today', sub: 'blue underlined link',
    pro: 'Clear words, one tap.', con: 'The only blue on the page; it pulls the eye from the family name and the people.', open: 'open-rename', openLbl: 'Opens the Rename sheet (as built)' },
  { id: 'r1', lbl: 'R1', sub: 'quiet pencil beside the name',
    pro: 'Quietest; sits by what it changes; one tap; 48 target; heard as “Rename the Kokkad family”.', con: 'Icon only: a pencil alone may not say “rename” to an 80-year-old; breaks RULES 2.5 (word with icon).', open: 'open-rename', openLbl: 'Same Rename sheet' },
  { id: 'r2', lbl: 'R2', sub: 'top-bar “Edit”, as the person page',
    pro: 'Same place and word as Joy’s page, so it is already learned; the title area is clean.', con: 'As drawn, a second tap through a sheet; Remove works only on an empty family, so the sheet usually has one real choice.', open: 'open-r2', openLbl: 'Choice sheet: Rename, then Remove (red, last)' },
  { id: 'r3', lbl: 'R3', sub: 'the name itself is tappable',
    pro: 'No extra control at all; the pencil glyph hints at it.', con: 'A title that is a button is easy to miss and easy to hit by accident; elders don’t expect headings to act.', open: 'open-rename', openLbl: 'Same Rename sheet' },
  { id: 'r4', lbl: 'R4', sub: '“⋯” more button in the top bar',
    pro: 'Room for more family actions later; nothing near the title.', con: 'Three dots hide the words; least findable for elders, and a sheet for one action.', open: 'open-r4', openLbl: 'Choice sheet: Rename, then Remove (red, last)' },
  { id: 'r5', lbl: 'R5', sub: 'a quiet row at the foot of the page',
    pro: 'Header is just name and count; the row uses the quiet add-row style and full words.', con: 'Out of sight under a long list; you scroll past 12 people to rename the family.', open: 'open-r5', openLbl: 'Foot of the page: after “Add someone”, set apart' },
];

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  let warnings = 0;
  for (const f of frames) {
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate((isFoot) => {
      drawLines();
      if (isFoot) { const vs = document.querySelector('.body.vs'); vs.style.overflow = 'auto'; vs.scrollTop = vs.scrollHeight; vs.style.overflow = 'hidden'; }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      // Targets: every control is 48 or more each way (RULES 8.1).
      for (const e of fr.querySelectorAll('.tgt,.topbar .slot,.tedit,.qadd,.crow,.shead .x')) { const q = e.getBoundingClientRect(); if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${q.width}x${q.height}: ${e.className}`); }
      return o;
    }, !!f.foot);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
  }

  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const shot = (id) => `<div class="shot"><img src="file://${path.join(tmp, id + '.png')}"></div>`;
  const col = (o) => `<figure>${o.tag ? `<div class="before">${o.tagText}</div>` : o.id === 'r2' ? '<div class="rec">Recommended</div>' : '<div class="prop">Option</div>'}
    <div class="lbl">${o.lbl}<span>${o.sub}</span></div>
    <div class="cap"><div class="pc"><b>+</b> ${o.pro}</div><div class="pc"><b>−</b> ${o.con}</div></div>
    ${shot(o.id)}<div class="sub2">${o.openLbl}</div>${shot(o.open)}</figure>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
figure .cap{min-height:150px} .pc{margin-top:4px} .pc b{display:inline-block;width:16px;font-weight:700}
.sub2{font-size:17px;font-weight:700;margin:24px 0 10px;color:#2A2D33}
.shot img{width:375px;height:${H}px}
.note{max-width:2580px}
</style></head><body>
<header>${logo}<h1>Family page: a quieter “Rename”. Which one?</h1></header>
<p class="idea" style="max-width:2400px">Today “Rename” is the only blue on the page. Each option keeps it reachable in one or two taps with a 48 target and no new colours; the hint “Tap a person to add their relatives.” is gone in every frame. True size, 375 wide; top: the top of the page; below: where the action leads.</p>
<div class="row">${OPTS.map(col).join('')}</div>
<p class="note"><b>Recommendation: R2, with one change.</b> Put “Edit” in the top bar exactly as on a person’s page (pencil and the word, heard as “Edit the Kokkad family”), but let it open the Rename sheet straight away: name field, Save, and, only when the family is empty, “Remove the Kokkad family” as the red underlined link last (RULES 2.4), as Edit does for a person. One tap, words not just an icon, one pattern on both pages, and the header is only the name and “12 people”. Second choice: R1, if Tony wants the control beside the name; test whether elders read the lone pencil.</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'rename-options.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('rename-options.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();
