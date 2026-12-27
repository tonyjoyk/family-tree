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
// The empty-family illustration from beta-married-in.
const illoEmpty = new Function(cut(fs.readFileSync(path.join(dir, '../beta-married-in/build.js'), 'utf8'), 'const illoEmpty = ', '`;\n', 'married-in illustration') + '`;\nreturn illoEmpty;')();
// The drawn keyboard from search-first (not part of the UI).
const KB = new Function(cut(fs.readFileSync(path.join(dir, '../search-first/build.js'), 'utf8'), 'const keys = ', '\n\n', 'search-first keyboard') + '\nreturn KB;')();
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
<body style="margin:0"><main class="frame${f.foot ? ' tabbed' : ''}${f.w === 320 ? ' w320' : ''}" style="height:${f.h || H}px${f.k ? ';--k:' + f.k : ''}">${f.html}</main><script>${drawLines.toString()}</script></body></html>`;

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

// ---------- R2, chosen: "Edit" opens one sheet to rename and remove (Tony: no extra tap) ----------
// The app's rule (FamilyScreen.tsx, RemoteTreeStore.ts): a family can be removed only when no one is in it, and never the
// last family; the server refuses otherwise ("it still has people in it"). So the sheet has two states:
//   (a) empty: "Remove the Kokkad family", the red underlined link, 32 below Save (RULES 2.4), opens the safe-first confirm;
//   (b) with people: no control; one inkMuted line in its place says when it can be removed. No dead red link, no tap
//       that only says no. The only family: neither the link nor the line.
// The sheet does not focus the field on opening (the Rename sheet does today), so the keyboard does not hide what is
// below Save; tapping the field brings it up.
const EDIT_CSS = `<style>
.rmz{margin-top:32px}
.rmz .meta{text-align:center;padding:0 8px}
.sheet.kbup{bottom:291px;padding-bottom:16px;max-height:calc(100% - 291px - 44px);overflow:hidden}
.kb.abs{position:absolute;left:0;right:0;bottom:0}
.emp{text-align:center}
</style>`;
const editSheet = (o = {}) => `${shead('Edit the Kokkad family')}${field('What is this family called?', 'Kokkad', { focus: o.kb, top: 8 })}
  <div class="btn primary save" style="margin-top:20px">Save</div>
  <div class="rmz">${o.empty ? '<div class="btn danger tgt">Remove the Kokkad family</div>' : '<p class="meta">You can remove the Kokkad family once no one is in it.</p>'}</div>`;
const confirmSheet = `${shead('Remove the Kokkad family?')}<div class="sents"><p class="p">No one is in it. Removing it can’t be undone.</p></div>
  <div class="stack" style="margin-top:24px"><div class="btn primary">Keep the Kokkad family</div><div class="btn danger tgt">Remove the Kokkad family</div></div>`;
const emptyTop = `${status}${BAR.edit}<div class="body vs">${H1}${COUNT().replace('12 people', 'No one added yet')}
  <div style="display:flex;justify-content:center;padding:40px 0 16px">${illoEmpty}</div>
  <p class="p emp">No one has been added to the Kokkad family yet.</p><div class="btn primary" style="margin-top:16px">Add the first person</div></div>`;
const over = (bg, sheet, cls = '') => `${EDIT_CSS}${bg}<div class="scrim"></div><div class="sheet ${cls}"><div class="handle"></div>${sheet}</div>`;
const H2 = 600;
const R2 = [
  { id: 'e-page', html: EDIT_CSS + top(BAR.edit, HEADS.plain), h: H, lbl: 'Family page', note: '“Edit” in the top bar, as on a person’s page; heard as “Edit the Kokkad family”. Under the name only “12 people”.' },
  { id: 'e-people', html: over(top(BAR.edit, HEADS.plain), editSheet()) + '<div class="home-ind abs"></div>', h: H2, lbl: 'Edit sheet, 12 people', tag: 'b',
    note: 'Rename here and Save. Remove isn’t allowed while people are in it, so no red link: one grey line in its place says when it can be.' },
  { id: 'e-empty', html: over(emptyTop, editSheet({ empty: true })) + '<div class="home-ind abs"></div>', h: H2, lbl: 'Edit sheet, empty family', tag: 'a',
    note: 'No one in it: “Remove the Kokkad family”, red and underlined, 32 below Save. The red button leaves the empty page.' },
  { id: 'e-confirm', html: over(emptyTop, confirmSheet) + '<div class="home-ind abs"></div>', h: H2, lbl: 'Confirm', tag: 'a',
    note: 'The safe-first confirm, as for a person: “Keep the Kokkad family” first and black, Remove last. Then “Removed the Kokkad family.”' },
  { id: 'e-320', html: over(top(BAR.edit, HEADS.plain), editSheet()), w: 320, h: 568, k: 2, lbl: '320, 200% text', tag: 'b',
    note: 'The sheet grows to the top and scrolls; the title wraps. Save, then the grey line, still read in order.' },
  { id: 'e-320-kb', html: over(top(BAR.edit, HEADS.plain), editSheet({ kb: true }), 'kbup') + KB.replace('class="kb"', 'class="kb abs"'), w: 320, h: 568, k: 2, kb: true,
    lbl: '320, 200%, typing', tag: 'b', note: 'After tapping the field: the sheet sits on the keyboard, scrolled so the field and Save show.' },
];

// ---------- render ----------
const ONLY_R2 = process.argv.includes('--r2'); // `node build.js --r2` renders only png/r2-edit-sheet.png
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  let warnings = 0;
  for (const f of ONLY_R2 ? R2 : [...frames, ...R2]) {
    await p.setViewportSize({ width: f.w || 375, height: Math.max(812, f.h || H) });
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate(([isFoot, kb]) => {
      drawLines();
      if (isFoot) { const vs = document.querySelector('.body.vs'); vs.style.overflow = 'auto'; vs.scrollTop = vs.scrollHeight; vs.style.overflow = 'hidden'; }
      if (kb) { const sh = document.querySelector('.sheet'), sv = sh.querySelector('.save'); sh.scrollTop = sv.offsetTop + sv.offsetHeight + 16 - sh.clientHeight; }
      const s0 = document.querySelector('.sheet:not(.kbup)'); if (s0 && s0.getBoundingClientRect().top < 44) { s0.style.top = '44px'; s0.style.overflow = 'hidden'; }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      // Targets: every control is 48 or more each way (RULES 8.1).
      for (const e of fr.querySelectorAll('.tgt,.topbar .slot,.tedit,.qadd,.crow,.shead .x')) { const q = e.getBoundingClientRect(); if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${q.width}x${q.height}: ${e.className}`); }
      return o;
    }, [!!f.foot, !!f.kb]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
  }

  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const shot = (id) => `<div class="shot"><img src="file://${path.join(tmp, id + '.png')}"></div>`;
  const col = (o) => `<figure>${o.tag ? `<div class="before">${o.tagText}</div>` : o.id === 'r2' ? '<div class="rec">Recommended</div>' : '<div class="prop">Option</div>'}
    <div class="lbl">${o.lbl}<span>${o.sub}</span></div>
    <div class="cap"><div class="pc"><b>+</b> ${o.pro}</div><div class="pc"><b>−</b> ${o.con}</div></div>
    ${shot(o.id)}<div class="sub2">${o.openLbl}</div>${shot(o.open)}</figure>`;
  const optionsHtml = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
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
  const render = async (file, html) => {
    const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
    const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
    await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    const out = path.join(pngDir, file);
    await sp.locator('body').screenshot({ path: out });
    await sp.context().close();
    const [w, h] = pngSize(out);
    if (w > 3000 || h > 7500) { warnings++; console.log('WARN', file, 'is', w + 'x' + h); }
    console.log(file, w + 'x' + h);
  };
  if (!ONLY_R2) await render('rename-options.png', optionsHtml);

  // R2 as chosen: one sheet to rename and remove.
  const TAG = { a: '<div class="rec">(a) No one in the family</div>', b: '<div class="prop">(b) People in the family</div>' };
  const efig = (f) => `<figure style="width:${f.w || 375}px">${TAG[f.tag] || '<div class="before">Page</div>'}<div class="lbl">${f.lbl}</div><div class="cap">${f.note}</div>
    <div class="shot"><img style="width:${f.w || 375}px;height:${f.h || H}px" src="file://${path.join(tmp, f.id + '.png')}"></div></figure>`;
  await render('r2-edit-sheet.png', `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
figure .cap{min-height:120px} .note{max-width:2400px} .row{gap:48px}</style></head><body>
<header>${logo}<h1>R2: “Edit” opens one sheet to rename or remove the family</h1></header>
<p class="idea" style="max-width:2400px">One tap from the page: rename in the field and Save. Remove follows the app’s rule (a family can be removed only when no one is in it, and never the last family): red link when it can be done, a plain grey line when it can’t. True size; the hint line is gone.</p>
<div class="row">${R2.map(efig).join('')}</div>
<p class="note"><b>Why a grey line for (b), not a red link that explains.</b> A red “Remove” that only answers “you can’t” is a control that does nothing (a dead end and a wasted tap, and it looks like it might delete 12 people). The line says the same at a glance, isn’t a target, and turns into the red link by itself once the family is empty. <b>Also:</b> the sheet doesn’t focus the field on opening, so the keyboard doesn’t cover Remove; the empty page loses its red “Remove” button (it now lives here); the only family shows neither link nor line.</p>
</body></html>`);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();
