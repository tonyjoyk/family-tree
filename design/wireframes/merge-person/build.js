#!/usr/bin/env node
// "Same person as…": make two copies of one person into one (backlog, 28 Dec 2026). Drawing only; no app code.
// Why: removing a duplicate cut the links it held, so children lost a father or mother. Two cases, in sample names:
//   (a) Joseph Parambil has a "Name not added" wife (from an import) holding his 8 children, and a named wife, Mary Joseph;
//   (b) Rosa came in with 3 children; later someone added "Rosa chechi" on her own. Removing Rosa cut the children's mother.
// Same method as ../remove-link/build.js: the batch 1 kit, page builders, page CSS and sheet styles are read from
// ../backlog-batch-1/build.js, the find screen from ../search-first/build.js, the live avatar figures (v2, colours B2)
// from ../avatar-v2/build.js. Nothing is copied.
// Renders every frame at 375 px, 2x, one PNG each, plus one overview sheet at 1x (under 3000 x 7500) into png/.
// Usage: node design/wireframes/merge-person/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-merge-person-'));
fs.mkdirSync(pngDir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- live avatars: v2 figures, colours B2 ----------
const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const NN = 'Name not added';
const G = {
  'Rosa chechi': 'f', Rosa: 'f', Rosy: 'f', Rosamma: 'f', 'Thomas Gomez': 'm', 'Paul Parambil': 'm', 'Lucy Paul': 'f', 'Peter Parambil': 'm',
  Anu: 'f', Biju: 'm', Cini: 'f', 'Joseph Parambil': 'm', 'Mary Joseph': 'f', Annie: 'f', Ben: 'm', Clara: 'f', David: 'm', Elsa: 'f', Felix: 'm',
};
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
// "Name not added": white, the dashed ring, the figure in its own colour (avatar v2). In these frames she is a woman.
const AV = (name, tint, cls = '') => (name === NN ? `<div class="av nn gf ${cls}">${fig('f')}</div>`
  : G[name] ? `<div class="av ob g${G[name]} ${cls}">${fig(G[name])}</div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);

// ---------- batch 1 kit (as remove-link) ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- frames ----------', 'batch 1 kit') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, mark, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, birthday, P, Q, rows, okU, sheetCss, css, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { ic, mark, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, birthday, P, Q, rows, okU, sheetCss, pngSize } = K;
// The find screen and its drawn keyboard, as search-first (place 'none': no "Add a new person" row; a copy is someone already in the tree).
const { find } = new Function('status', 'topbar', 'ic', 'group', 'rows', 'Q',
  cut(read('search-first/build.js'), 'const keys = ', '// A bottom sheet over a page', 'search-first find screen') + 'return { find };')(status, topbar, ic, group, rows, Q);

const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.topbar{z-index:2;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}
.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
.av.nn .f2{width:28px;height:28px;stroke-width:1.7143}
.lrows{margin-top:8px}
.lrow{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;min-height:64px;padding:8px 0;border-top:1px solid var(--hairline)}
.lrow:last-child{border-bottom:1px solid var(--hairline)}
.lrow .lt{flex:1 1 auto;min-width:calc(120px*var(--k))}
.lrow .ln{font-size:calc(17px*var(--k));line-height:1.4;font-weight:600}
.lrow .lk{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted)}
.rml{flex:none;display:flex;align-items:center;min-height:48px;padding:0 4px;margin-right:-4px;color:var(--muted);font-size:calc(16px*var(--k));font-weight:500;text-decoration:underline;text-underline-offset:3px}
/* The new link in the Edit form: ink, underlined, one 48 target (RULES 2.3, 8.1) */
.twice{display:flex;align-items:center;min-height:48px;margin-top:4px;padding:0 4px;margin-left:-4px;width:max-content;max-width:100%;font-size:calc(17px*var(--k));line-height:1.35;font-weight:500;color:var(--ink);text-decoration:underline;text-underline-offset:3px;border-radius:6px}
/* The confirm sheet: the two people, names first; "Kept" / "Removed" lead the second line in ink */
.sheet .mrows{margin-top:4px}
.sheet .mrows .prow{min-height:72px}
.sheet .mrows .rel b{color:var(--ink);font-weight:700}
.swap{display:flex;align-items:center;min-height:48px;margin-top:8px;padding:0 4px;margin-left:-4px;width:max-content;max-width:100%;font-size:calc(16px*var(--k));line-height:1.35;font-weight:500;color:var(--muted);text-decoration:underline;text-underline-offset:3px;border-radius:6px}
/* The yellow panel in "Add the name": the one question to answer before typing (RULES 3.2) */
.panel .q{font-size:calc(19px*var(--k));line-height:1.3;font-weight:700}
.panel .who .nm{font-size:calc(17px*var(--k));font-weight:600;line-height:1.35}
.panel .who .rel{font-size:calc(16px*var(--k));color:var(--muted);line-height:1.35}
.panel .who .txt{min-width:0}
.frame[style*="--k:2"] .choice2{grid-template-columns:1fr}
.frame[style*="--k:2"] .sheet .mrows .prow{align-items:flex-start}
</style>`;

// ---------- page parts ----------
const T = (s) => s.replace(/'/g, '’');
const ident = (who, rl, fam) => `<div class="ident" style="margin-top:4px">${AV(who, '', 'lg')}
  <div class="who"><h1 class="display">${who}</h1>${rl ? `<p class="rl">${T(rl)}</p>` : ''}<p class="meta fm">${fam}</p></div></div><div style="height:8px"></div>`;
const R = (n, line, o = {}) => P(n, T(line), '', o);
const NNR = (line, o = {}) => P(NN, T(line), '', o).replace('class="prow', 'class="prow nnrow');

// Case (a): Joseph Parambil. His 8 children hang off the "Name not added" wife from the import.
const KIDS = [['Annie', 'Daughter · age 48'], ['Ben', 'Son · age 46'], ['Clara', 'Daughter · age 44'], ['David', 'Son · age 42'], ['Elsa', 'Daughter · age 40'], ['Felix', 'Son · age 38']];
const josephPage = (o = {}) => `${status}${topbarEdit('Joseph Parambil')}${o.line || ''}
<div class="body vs">
  ${trail('Parambil family', 'Joseph Parambil')}${ident('Joseph Parambil', "Paul Parambil's son", 'Parambil family')}${rows(Q('Add a relative'))}
  ${group('Parents')}${rows(R('Paul Parambil', 'Father · age 90'))}
  <div id="wife">${group('Wife')}</div>${rows(R('Mary Joseph', 'Wife · age 70'), ...(o.after ? [] : [NNR('Mother of Annie and 7 others', { tap: o.tap })]))}
  ${group('Children')}${rows(...KIDS.map(([n, l]) => R(n, l)))}
</div>${tabs()}`;
// "Add the name" (the form a "Name not added" row opens today), with the new yellow panel on top.
const addName = () => `${status}${topbar('back')}
<div class="body vs end24">
  <p class="meta ovl">Add the name</p>
  <h1 class="title">Annie’s mother</h1>
  <div class="panel" style="margin-top:16px">
    <p class="q">Is she Mary Joseph?</p>
    <div class="who">${AV('Mary Joseph', '')}<div class="txt"><div class="nm">Mary Joseph</div><div class="rel">Joseph Parambil’s wife</div></div></div>
    <div class="btn secondary tapme">Yes, she is Mary Joseph</div>
  </div>
  ${field('Name the family uses', '', { ph: true, top: 24, hint: 'The name everyone calls them, like Rosa or Ben.' })}
  ${field('Full name (if you know it)', '', { ph: true })}
  ${gender('f')}
  <div class="btn primary" style="margin-top:32px">Save</div><div style="height:120px"></div>
</div>`;

// Case (b): Rosa chechi (added later; her parents are on her page) and Rosa (imported; husband and 3 children).
const lrow = (name, kind, aria) => `<div class="lrow"><div class="lt"><div class="ln">${name}</div><div class="lk">${T(kind)}</div></div><a class="rml tgt" role="button" aria-label="${T(aria)}">Remove link</a></div>`;
const editRosa = () => `${status}${topbar('back')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">Edit Rosa chechi’s details</h1>
  ${field('Name the family uses', 'Rosa chechi', { hint: 'The name everyone calls them, like Rosa or Ben.' })}
  ${field('Full name (if you know it)', '', { ph: true })}
  ${gender('f')}${birthday}
  <div class="field" id="alive"><label>Alive or in memory</label><div class="choice2"><div class="choice on"><i></i>With us</div><div class="choice"><i></i>In memory</div></div></div>
  <div class="btn primary" style="margin-top:32px">Save</div>
  <div>${group('Linked to')}</div>
  <div class="lrows">${lrow('Paul Parambil', 'Father', "Remove Paul Parambil as Rosa chechi's father")}${lrow('Lucy Paul', 'Mother', "Remove Lucy Paul as Rosa chechi's mother")}</div>
  ${group('In the tree twice?')}
  <a class="twice tgt tapme" role="button" aria-label="Rosa chechi is the same person as someone else in the tree. Choose who.">Rosa chechi is the same person as…</a>
  <div class="btn danger tgt" style="margin-top:32px">Remove Rosa chechi from the tree</div><div style="height:160px"></div>
</div>`;
const rosaPage = (o = {}) => `${status}${topbarEdit('Rosa chechi')}${o.line || ''}
<div class="body vs">
  ${trail('Parambil family', 'Rosa chechi')}${ident('Rosa chechi', "Paul Parambil's daughter", 'Parambil family')}${rows(Q('Add a relative'))}
  ${group('Parents')}${rows(R('Paul Parambil', 'Father · age 90'), R('Lucy Paul', 'Mother · age 86'))}
  ${group('Husband')}${rows(R('Thomas Gomez', 'Husband · age 68'))}
  ${group('Children')}${rows(R('Anu', 'Daughter · age 40'), R('Biju', 'Son · age 38'), R('Cini', 'Daughter · age 35'), Q('Add a child'))}
  ${group('Brothers and sisters')}${rows(R('Peter Parambil', 'Brother · age 62'), Q('Add a brother or sister'))}
</div>${tabs()}`;
const PICK = { over: 'In the tree twice', title: 'Same person as Rosa chechi', place: 'none' };
const pickGuess = (tap) => find({ ...PICK, unfocused: true, kb: false, header: 'Is it one of these?',
  list: [R('Rosa', "Thomas Gomez's wife · age 64", { tap }), R('Rosy', 'Gomez family · age 30')] });
const pickLucy = (o = {}) => find({ ...PICK, typed: 'Lu', unfocused: o.kb === false, kb: o.kb, header: 'In the tree', list: [R('Lucy Paul', "Rosa chechi's mother", { nochev: true, tap: o.tap })] });
const pickRosamma = () => find({ ...PICK, typed: 'Rosam', unfocused: true, kb: false, header: 'In the tree', list: [R('Rosamma', "Peter Parambil's wife · age 60", { nochev: true })] });
const findAnnie = () => find({ over: 'Add to Annie’s family', title: 'Annie’s mother', unfocused: true, kb: false, header: 'Is it one of these?', place: 'list',
  list: [R('Mary Joseph', "Joseph Parambil's wife", { tap: true })] });

// ---------- sheets ----------
const sheet = (title, inner) => `<div class="scrim"></div><div class="sheet"><div class="handle"></div>${shead(T(title))}${inner}</div><div class="home-ind abs"></div>`;
// The confirm sheet (UX-COPY: the title names the change; the two people, names first; one short line of what moves;
// the choice that loses nothing first, in black; the action last, in red; RULES 1.1, 2.4).
const merge = (keep, copy, moves) => sheet(`Make ${keep[0]} and ${copy[0]} one person?`, `
  <div class="rows mrows">${P(keep[0], `<b>Kept</b> · ${T(keep[1])}`, '', { nochev: true })}${P(copy[0], `<b>Removed</b> · ${T(copy[1])}`, '', { nochev: true })}</div>
  <div class="sents"><p class="p">${T(moves)}</p></div>
  <a class="swap tgt" role="button">Switch which one is kept</a>
  <div class="stack" style="margin-top:24px"><div class="btn primary">Keep both</div><div class="btn danger tgt">Make one person</div></div>`);
const MERGE_A = merge(['Rosa chechi', "Paul Parambil's daughter"], ['Rosa', "Thomas Gomez's wife"], "Rosa's husband and 3 children move to Rosa chechi.");
const MERGE_B = merge(['Rosa', "Thomas Gomez's wife"], ['Rosa chechi', 'Parambil family'], "Rosa chechi's father and mother move to Rosa.");
// Refused (as "Thomas can't be Joy's brother"): what happened, then what to do; two outlined buttons, no black one.
const refuse = (title, body, b2) => sheet(title, `<div class="sents"><p class="p">${T(body)}</p></div>
  <div class="stack" style="margin-top:24px"><div class="btn secondary">Choose someone else</div><div class="btn secondary">${T(b2)}</div></div>`);
const undo = (t) => okU(T(t), true);

// ---------- frames ----------
const ROWS = [
  { h: 'Two ways in', sub: 'the Edit form, for any two copies; the “Name not added” row, for the unnamed one', frames: [
    { id: '01-entry-edit-form', tag: 'p', lbl: 'Edit form', html: editRosa(), scroll: 'alive', notab: true, note: 'New, under “Linked to”: “Rosa chechi is the same person as…”. It sits just above “Remove … from the tree”, so whoever came to remove a copy sees it first.' },
    { id: '02-entry-name-not-added', tag: 'p', lbl: '“Name not added” row', html: josephPage({ tap: true }), scroll: 'wife', note: 'Case (a). The unnamed wife now shows in the Wife group while she is a mother of his children: “Mother of Annie and 7 others”.' },
  ] },
  { h: 'Same person as…', sub: 'case (b): Rosa chechi, added later, and Rosa, imported with a husband and 3 children', frames: [
    { id: '03-pick', tag: 'p', lbl: 'Pick the other copy', html: pickGuess(true), note: 'The find screen. Guesses first: the same or a close name. No “Add a new person”: a copy is someone already in the tree.' },
    { id: '04-confirm-a', tag: 'a', lbl: 'Confirm: the page you’re on is kept', html: pickGuess() + MERGE_A, note: 'Both people, names first. What moves in one line. “Keep both” in black first; “Make one person” in red, last.' },
    { id: '05-confirm-b', tag: 'b', lbl: 'Confirm: the fuller copy is kept', html: pickGuess() + MERGE_B, note: 'The app keeps the copy with more links and details. Here that drops “Rosa chechi”, the name the family now uses.' },
    { id: '06-result', tag: 'p', lbl: 'Result', html: rosaPage({ line: undo('Rosa chechi and Rosa are one person now.') }), note: 'One save. Her page now has her husband and 3 children; her empty details came from Rosa. One Undo puts both back.' },
    { id: '07-confirm-200', tag: 'a', lbl: 'Confirm at 200% text', html: pickGuess() + MERGE_A, k: 2, h: 1530, note: 'Drawn taller to show the whole sheet; on a phone it scrolls. Second lines wrap; buttons stay stacked, full width.' },
  ] },
  { h: 'A “Name not added” wife', sub: 'case (a): two taps, no confirm sheet (she has no name or details to lose)', frames: [
    { id: '08-add-name-panel', tag: 'p', lbl: 'Add the name', html: addName(), notab: true, note: 'The row opens today’s “Add the name” form. New: the yellow panel names the likely one, his only named wife.' },
    { id: '09-name-not-added-result', tag: 'p', lbl: 'Result', html: josephPage({ after: true, line: undo('Mary Joseph is now mother to Annie and 7 others.') }), scroll: 'wife', note: 'Back on his page. The unnamed row is gone; all 8 children have Mary Joseph as mother. One Undo.' },
    { id: '10-from-a-child', tag: 't', lbl: 'From a child’s page', html: findAnnie(), note: 'Already live: “Add Annie’s mother” suggests Mary Joseph first, and fills the place for all 8. Only its status line changes, to frame 9’s.' },
  ] },
  { h: 'Refused', sub: 'plain words, then what to do; the same sheet shape as “… can’t be … brother”', frames: [
    { id: '11-refused-row', tag: 'p', lbl: 'Typed: someone she can’t be', html: pickLucy({ tap: true }), note: 'Guesses never offer someone who would be refused. Typed, they show without a chevron.' },
    { id: '12-refused-loop', tag: 'p', lbl: 'Would make a loop', html: pickLucy({ kb: false }) + refuse('Lucy Paul and Rosa chechi can’t be one person', "Lucy Paul is Rosa chechi's mother.", "Open Lucy Paul's page"), note: 'Her own mother, child, grandparent or husband: one person can’t be both.' },
    { id: '13-refused-parents', tag: 'p', lbl: 'Different fathers', html: pickRosamma() + refuse('Rosamma and Rosa chechi can’t be one person', 'They have different fathers. Remove the wrong one first.', "Edit Rosamma's details"), note: 'Both have a named father (or mother) and they differ. “Edit Rosamma’s details” opens her form at “Linked to”.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames);
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame${f.notab ? '' : ' tabbed'}"${f.k || f.h ? ` style="${f.k ? `--k:${f.k};` : ''}${f.h ? `height:${f.h}px` : ''}"` : ''}>${f.html}</main></body></html>`;

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of frames) {
    await p.setViewportSize({ width: 375, height: f.h || 812 });
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate((scroll) => {
      const vs = document.querySelector('.body.vs');
      if (scroll === 'end') vs.scrollTop = vs.scrollHeight; else if (scroll) vs.scrollTop += document.getElementById(scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - 2;
      const sh = document.querySelector('.sheet'); if (sh && sh.getBoundingClientRect().top < 44) { sh.style.top = '44px'; sh.style.overflow = 'auto'; sh.scrollTop = sh.scrollHeight; sh.style.overflow = 'hidden'; }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.tgt,.topbar .slot,.tedit,.qadd,.prow,.shead .x,.btn')) {
        const q = e.getBoundingClientRect(); if (!q.height) continue;
        if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`);
      }
      // One line at normal text for status lines, rows' second lines and add rows (RULES 6.7; a line with Undo may take two).
      if (!document.querySelector('.frame[style*="--k:2"]')) for (const e of fr.querySelectorAll('.prow .rel,.qadd .t,.rml,.twice,.swap')) {
        const rg = document.createRange(); rg.selectNodeContents(e);
        const tops = new Set([...rg.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top)));
        if (tops.size > 1) o.push('wraps: ' + e.textContent.slice(0, 40));
      }
      return o;
    }, f.scroll);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }

  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const TAG = { p: '<div class="rec">Proposed</div>', a: '<div class="rec">Option A · recommended</div>', b: '<div class="before">Option B</div>', t: '<div class="before">Live today</div>' };
  const figure = (f) => `<figure style="width:375px">${TAG[f.tag]}<div class="lbl">${f.lbl}</div><div class="cap">${f.note}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const rec = `<div class="note" style="flex:none;width:1150px;align-self:flex-start;margin-top:64px"><b>Recommended: A.</b> The page you’re on is kept; “Switch which one is kept” covers starting from the wrong page. Predictable, and it keeps the name the family uses now.<br><br>
    <b>What happens:</b> every link of the copy (as father, mother, second father or mother, husband or wife) moves to the one kept; its empty details are filled from the copy; the copy is removed. One save, one Undo.<br><br>
    <b>A “Name not added” copy</b> asks nothing: she has no name or details to lose. Two taps, then Undo.<br><br>
    <b>Refused</b> when one would become their own parent, child or husband, or when both have a different named father or mother.</div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2:first-of-type{margin-top:36px}</style></head><body>
<header>${logo}<h1>Same person as…: make two copies of one person into one</h1></header>
<p class="idea" style="max-width:2450px">Removing a copy cuts every link it holds, so children lose a father or mother. “Same person as…” moves the links to the one you keep instead, then removes the copy. Sample names; true size, 375 wide.</p>
${ROWS.map((r, i) => `<h2>${r.h}<span>${r.sub}</span></h2><div class="row">${r.frames.map(figure).join('')}${i === 0 ? rec : ''}</div>`).join('\n')}
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'merge-person-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('merge-person-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();
