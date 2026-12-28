#!/usr/bin/env node
// Remove a wrong link without removing the person (backlog, Tony 28 Dec 2026). Two options, A recommended:
//   A: the person's Edit form gets a "Linked to" section, each stored link with a quiet "Remove link";
//   B: each relation row on the person page gets a "⋯" opening "Joy is not Tony's father?".
// Same method as ../rename-options/build.js: the batch 1 kit, page builders, page CSS and sheet styles are read from
// ../backlog-batch-1/build.js; the live avatar figures (v2, colours B2) from ../avatar-v2/build.js. Nothing is copied.
// One sheet, rendered at 1x: png/remove-link-overview.png (about 2600 wide, under 7500 tall).
// Usage: node design/wireframes/remove-link/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-remove-link-'));
fs.mkdirSync(pngDir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- live avatars: v2 figures, colours B2 (man #5985E8 on #EEF3FF, woman #D6628F on #FFF0F5) ----------
const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { Tony: 'm', Joy: 'm', Mini: 'f', Tina: 'f', Biju: 'm', Anu: 'f', Rosy: 'f', Rosamma: 'f', Varghese: 'm', Ouseph: 'm', Mariakutty: 'f' };
const AV = (name, tint, cls = '') => (G[name]
  ? `<div class="av ob g${G[name]} ${cls}"><svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[G[name]]}</svg></div>`
  : `<div class="av ${tint} ${cls}">${name[0]}</div>`);

// ---------- batch 1 kit (as rename-options) ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- frames ----------', 'batch 1 kit') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, mark, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, birthday, P, Q, rows, okU, sheetCss, css, drawLines, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { I, ic, mark, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, birthday, P, Q, rows, okU, sheetCss, pngSize } = K;
I.more = '<circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.topbar{z-index:2;box-shadow:0 10px 0 #fff} /* a scrolled form: nothing peeks out under the bar */
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}
.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
.lhint{margin-top:4px}
.lrows{margin-top:8px}
.lrow{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;min-height:64px;padding:8px 0;border-top:1px solid var(--hairline)}
.lrow:last-child{border-bottom:1px solid var(--hairline)}
.lrow .lt{flex:1 1 auto;min-width:calc(120px*var(--k))}
.lrow .ln{font-size:calc(17px*var(--k));line-height:1.4;font-weight:600}
.lrow .ln.nn{color:var(--muted);font-weight:500}
.lrow .lk{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted)}
.rml{flex:none;display:flex;align-items:center;min-height:48px;padding:0 4px;margin-right:-4px;color:var(--muted);font-size:calc(16px*var(--k));font-weight:500;text-decoration:underline;text-underline-offset:3px}
.mbtn{flex:none;width:48px;height:48px;display:flex;align-items:center;justify-content:center;color:var(--muted);margin:0 -8px 0 -6px;border-radius:8px}
.mbtn .ic{width:22px;height:22px}
.frame[style*="--k:2"] .choice2,.frame[style*="--k:2"] .row3{grid-template-columns:1fr}
.frame[style*="--k:2"] .lrow{flex-direction:column;align-items:flex-start;padding:12px 0 4px}
</style>`;

// ---------- pages ----------
const T = (s) => s.replace(/'/g, '’');
const ident = (who, rl, fam = 'Kokkad family') => `<div class="ident" style="margin-top:4px">${AV(who, '', 'lg')}
  <div class="who"><h1 class="display">${who}</h1>${rl ? `<p class="rl">${T(rl)}</p>` : ''}<p class="meta fm">${fam}</p></div></div><div style="height:8px"></div>`;
// A relation row; o.more puts the "⋯" button (option B) before the chevron.
const R = (n, line, o = {}) => { const h = P(n, T(line), ''); return o.more ? h.replace('<svg class="ic chev"', `<div class="mbtn" role="button" aria-label="${o.more}">${ic('more')}</div><svg class="ic chev"`) : h; };
const tonyPage = (o = {}) => `${status}${topbarEdit('Tony')}${o.line || ''}
<div class="body vs">
  ${trail('Kokkad family', 'Tony')}${ident('Tony', "Joy's son")}${rows(Q('Add a relative'))}
  ${group('Parents')}${rows(...(o.noJoy ? [] : [R('Joy', 'Father · age 62', { more: o.more && "Change Joy's link to Tony" })]), R('Mini', 'Mother', { more: o.more && "Change Mini's link to Tony" }), ...(o.noJoy ? [Q(T("Add Tony's father"))] : []))}
  ${group('Wife')}${rows(o.noWife ? Q(T("Add Tony's wife")) : R('Rosamma', 'Wife · age 35', { more: o.more && "Change Rosamma's link to Tony" }))}
  ${group('Children')}${rows(Q('Add a child'))}
  ${group('Brothers and sisters')}${rows(R('Tina', 'Sister · age 33', { more: o.more && "Change Tina's link to Tony" }), R('Biju', 'Brother · age 30'), R('Anu', 'Sister · age 27'), R('Rosy', 'Sister · age 24'), Q('Add a brother or sister'))}
</div>${tabs()}`;
// Joy, the wrong father of five (adding a parent links all the brothers and sisters).
const KIDS = [['Tony', 'Son · age 36'], ['Tina', 'Daughter · age 33'], ['Biju', 'Son · age 30'], ['Anu', 'Daughter · age 27'], ['Rosy', 'Daughter · age 24']];
const joyPage = (o = {}) => `${status}${topbarEdit('Joy')}${o.line || ''}
<div class="body vs">
  ${trail('Kokkad family', 'Joy')}${ident('Joy', "Ouseph's son")}${rows(Q('Add a relative'))}
  ${group('Parents')}${rows(R('Ouseph', 'Father · age 88'), R('Mariakutty', 'Mother'))}
  ${group('Wife')}${rows(R('Mini', 'Wife · age 58'))}
  ${group('Children')}${rows(...(o.noKids ? [] : KIDS.map(([n, l]) => R(n, l))), Q('Add a child'))}
</div>${tabs()}`;
// Varghese: his father is a "Name not added" person who is also Ouseph's father. On the person page an unnamed parent
// is an open place ("Add Varghese's father"), so the link shows only as Ouseph under BROTHERS AND SISTERS (RULES 5.6).
const vargPage = (o = {}) => `${status}${topbarEdit('Varghese')}${o.line || ''}
<div class="body vs">
  ${trail('Kokkad family', 'Varghese')}${ident('Varghese', '')}
  ${o.after ? `${group('Relatives')}${rows(Q(T("Add Varghese's father or mother")), Q('Add a relative'))}`
    : `${rows(Q('Add a relative'))}${group('Parents')}${rows(Q(T("Add Varghese's father or mother")))}
  ${group('Brothers and sisters')}${rows(R('Ouseph', 'Brother · age 88', { more: o.more && "Change Ouseph's link to Varghese" }), Q('Add a brother or sister'))}`}
</div>${tabs()}`;
// The Edit form, scrolled to Save and the new "Linked to" section; "Remove … from the tree" stays last (RULES 2.4).
const lrow = (name, kind, aria, nn) => `<div class="lrow"><div class="lt"><div class="ln${nn ? ' nn' : ''}">${name}</div><div class="lk">${T(kind)}</div></div><a class="rml tgt" role="button" aria-label="${T(aria)}">Remove link</a></div>`;
const editForm = (who, g, links, o = {}) => `${status}${topbar('back')}${o.line || ''}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">Edit ${who}’s details</h1>
  ${field('Name the family uses', who, { hint: 'The name everyone calls them, like Joy or Annu.' })}
  ${field('Full name (if you know it)', '', { ph: true })}
  ${gender(g)}${birthday}
  <div class="field" id="alive"><label>Alive or in memory</label><div class="choice2"><div class="choice on"><i></i>With us</div><div class="choice"><i></i>In memory</div></div></div>
  <div class="btn primary" id="save" style="margin-top:32px">Save</div>
  <div id="links">${group('Linked to')}</div>
  <p class="meta lhint">Brothers and sisters come through the parents.</p>
  <div class="lrows">${links}</div>
  <div class="btn danger tgt" style="margin-top:32px">Remove ${who} from the tree</div><div style="height:160px"></div>
</div>`;
const TONY_LINKS = lrow('Joy', 'Father', "Remove Joy as Tony's father") + lrow('Mini', 'Mother', "Remove Mini as Tony's mother") + lrow('Rosamma', 'Wife', "Remove Rosamma as Tony's wife");
const VARG_LINKS = lrow('Name not added', "Father · also Ouseph's father", "Remove the link to Varghese's father", true);
const confirm = (title, body, keep, remove) => `<div class="scrim"></div><div class="sheet"><div class="handle"></div>${shead(T(title))}
  <div class="sents"><p class="p">${T(body)}</p></div>
  <div class="stack" style="margin-top:24px"><div class="btn primary">${T(keep)}</div><div class="btn danger tgt">${T(remove)}</div></div></div><div class="home-ind abs"></div>`;

// ---------- frames ----------
const JOY = ["Remove Joy as Tony's father?", 'Joy stays in the tree. Only this link is removed.', "Keep Joy as Tony's father", "Remove Joy as Tony's father"];
const ROS = ["Remove Rosamma as Tony's wife?", 'Rosamma stays in the tree. Only this link is removed.', "Keep Rosamma as Tony's wife", "Remove Rosamma as Tony's wife"];
const VAR = ["Remove the link to Varghese's father?", "His name isn't added yet. He is also Ouseph's father, so Varghese will no longer be Ouseph's brother.", 'Keep Varghese linked to his father', 'Remove the link to his father'];
const ALL5 = ['Remove Joy as father of 5 children?', 'Joy will no longer be the father of Tony, Tina, Biju, Anu and Rosy. They all stay in the tree.', 'Keep Joy as their father', 'Remove Joy as their father'];
// From a child's page when brothers and sisters share him: keep first, then the usual case, then the narrow one.
const confirm3 = `<div class="scrim"></div><div class="sheet"><div class="handle"></div>${shead(T("Remove Joy as Tony's father?"))}
  <div class="sents"><p class="p">${T('Joy is also the father of Tina, Biju, Anu and Rosy. Everyone stays in the tree.')}</p></div>
  <div class="stack" style="margin-top:24px"><div class="btn primary">${T("Keep Joy as Tony's father")}</div><div class="btn danger tgt">Remove Joy as father of all 5</div><div class="btn danger tgt">${T("Remove Joy as Tony's father only")}</div></div></div><div class="home-ind abs"></div>`;
const JOY_LINKS = lrow('Ouseph', 'Father', "Remove Ouseph as Joy's father") + lrow('Mini', 'Wife', "Remove Mini as Joy's wife") + lrow('Tony, Tina and 3 more', 'Children · 5', 'Remove Joy as father of 5 children');
const undo = (t) => okU(T(t), true);
const A = 'a', B = 'b';
const ROWS = [
  { h: 'From the father’s page', sub: 'a wrong father of 5: one removal for all', frames: [
    { id: 'p1', tag: A, lbl: 'Entry: Edit', html: joyPage(), note: 'Joy was linked as father by mistake, so all five brothers and sisters came with him.' },
    { id: 'p2', tag: A, lbl: 'Linked to', html: editForm('Joy', 'm', JOY_LINKS), scroll: 'alive', note: 'Children are one row, “Tony, Tina and 3 more”, with one “Remove link”.' },
    { id: 'p3', tag: A, lbl: 'Confirm', html: editForm('Joy', 'm', JOY_LINKS) + confirm(...ALL5), scroll: 'alive', note: 'Names all five once. Keep first in black, the red remove last (RULES 2.4, 2.5).' },
    { id: 'p4', tag: A, lbl: 'After', html: joyPage({ noKids: true, line: undo('Joy is no longer the father of 5 children.') }), note: 'One save, one Undo: Undo puts all five back, or none if one was changed meanwhile.' },
    { id: 'p5', tag: A, lbl: '320, 200%', html: editForm('Joy', 'm', JOY_LINKS).replace('<div style="height:160px"></div>', ''), scroll: 'end', w: 320, k: 2, note: 'The names wrap; “Remove link” drops under them; still a 48 target.' },
  ] },
  { h: 'From a child’s page', sub: 'three choices when brothers and sisters share him; two when not', frames: [
    { id: 'c1', tag: A, lbl: 'Linked to', html: editForm('Tony', 'm', TONY_LINKS), scroll: 'alive', note: 'Tony’s Edit form: each of his own links, with a quiet “Remove link”.' },
    { id: 'c2', tag: A, lbl: 'Three choices', html: editForm('Tony', 'm', TONY_LINKS) + confirm3, scroll: 'alive', note: 'Keep first; then “all 5”, the usual case after a wrong link; the narrow “only” last.' },
    { id: 'c3', tag: A, lbl: 'After: all 5', html: tonyPage({ noJoy: true, line: undo('Joy is no longer the father of 5 children.') }), note: 'Father is an open place; the four stay his brothers and sisters through Mini.' },
    { id: 'c4', tag: A, lbl: 'After: only Tony', html: tonyPage({ noJoy: true, line: undo("Joy is no longer Tony's father.") }), note: 'Same page, the narrow line. Joy stays the father of the other four.' },
    { id: 'c5', tag: A, lbl: '320, 200%', html: editForm('Tony', 'm', TONY_LINKS) + confirm3, scroll: 'links', w: 320, k: 2, note: 'The sheet grows to the top and scrolls; drawn at its end: three stacked choices, keep first, each 48 or more.' },
    { id: 'c6', tag: A, lbl: 'No one shares him', html: editForm('Tony', 'm', TONY_LINKS) + confirm(...JOY), scroll: 'alive', note: 'If no brother or sister has him as father too: the plain two-choice sheet.' },
  ] },
  { h: 'Wife or husband, and a parent with no name', sub: 'unchanged from the first round, copy names the person', frames: [
    { id: 'a5', tag: A, lbl: 'Wrong wife', html: editForm('Tony', 'm', TONY_LINKS) + confirm(...ROS), scroll: 'alive', note: 'Removed on both. Children together keep both parents; then the body says so.' },
    { id: 'a6', tag: A, lbl: 'After', html: tonyPage({ noWife: true, line: undo("Rosamma is no longer Tony's wife.") }), note: '“Add Tony’s wife” comes back. Rosamma stays in the tree.' },
    { id: 'a7', tag: A, lbl: 'Before', html: vargPage(), note: 'Varghese’s unnamed father is an open place on the page; the link shows only as Ouseph, “Brother”.' },
    { id: 'a8', tag: A, lbl: 'Linked to', html: editForm('Varghese', 'm', VARG_LINKS), scroll: 'alive', note: 'In the form it is a row: “Name not added”, “Father · also Ouseph’s father”.' },
    { id: 'a9', tag: A, lbl: 'Confirm', html: editForm('Varghese', 'm', VARG_LINKS) + confirm(...VAR), scroll: 'alive', note: 'The brother is the whole point here, so the sheet says it. Buttons name Varghese.' },
    { id: 'a10', tag: A, lbl: 'After', html: vargPage({ after: true, line: undo('Varghese is no longer Ouseph’s brother.') }), note: 'No relatives left: the RELATIVES pair (5.6). The unnamed father stays for Ouseph.' },
  ] },
  { h: 'Option B: “⋯” on each relation row', sub: 'not chosen', frames: [
    { id: 'b1', tag: B, lbl: 'Entry', html: tonyPage({ more: true }), note: 'A 48 “⋯” on every person row. More controls beside the names.' },
    { id: 'b2', tag: B, lbl: 'Sheet', html: tonyPage({ more: true }) + confirm("Joy is not Tony's father?", 'Joy stays in the tree. Only this link is removed.', "Keep Joy as Tony's father", "Remove Joy as Tony's father"), note: 'One tap fewer, but an unnamed father has no row to carry it.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames);
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame tabbed${f.w === 320 ? ' w320' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${f.html}</main></body></html>`;

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of frames) {
    await p.setViewportSize({ width: f.w || 375, height: 812 });
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate((scroll) => {
      const vs = document.querySelector('.body.vs');
      if (scroll === 'end') vs.scrollTop = vs.scrollHeight; else if (scroll) vs.scrollTop += document.getElementById(scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - 2;
      const sh = document.querySelector('.sheet'); if (sh && sh.getBoundingClientRect().top < 44) { sh.style.top = '44px'; sh.style.overflow = 'auto'; sh.scrollTop = sh.scrollHeight; sh.style.overflow = 'hidden'; } // a tall sheet scrolls: drawn at its end
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.tgt,.mbtn,.topbar .slot,.tedit,.qadd,.prow,.shead .x')) {
        const q = e.getBoundingClientRect(); if (!q.height) continue;
        if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`);
      }
      return o;
    }, f.scroll);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
  }

  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const TAG = { a: '<div class="rec">Option A · chosen</div>', b: '<div class="before">Option B · not chosen</div>' };
  const fig = (f) => `<figure style="width:${f.w || 375}px">${TAG[f.tag]}<div class="lbl">${f.lbl}</div><div class="cap">${f.note}</div>
    <div class="shot"><img style="width:${f.w || 375}px" src="file://${path.join(tmp, f.id + '.png')}"></div></figure>`;
  const rec = `<div class="note" style="flex:none;width:1400px;margin-top:64px"><b>Chosen: A</b> (Tony, 28 Dec 2026), with one removal for a wrong father or mother of several children.<br><br>
    <b>From the father’s page:</b> his children are one row and one sheet; one save, one Undo.<br><br>
    <b>From a child’s page:</b> when brothers and sisters share him, the sheet offers “all 5” (the usual case: adding a parent links them all) and “only Tony”; otherwise the plain two-choice sheet.<br><br>
    <b>Why not B:</b> a “⋯” on every row crowds the names, and a father with no name has no row to carry one.<br><br>
    <b>Open for the audit:</b> unsaved changes in the form when a link is removed (proposal: the removal is saved on its own; the form closes only if nothing else is unsaved).</div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2:first-of-type{margin-top:36px}</style></head><body>
<header>${logo}<h1>Remove a wrong link without removing the person</h1></header>
<p class="idea" style="max-width:2450px">Today a wrong link (a brother linked as a father) can only be taken back with the Undo on the status line, and that goes when you leave the page; after that the only way is to remove the person. Both options remove just the link, safe-first, with Undo after. Sample names; true size, 375 wide.</p>
${ROWS.map((r, i) => `<h2>${r.h}<span>${r.sub}</span></h2><div class="row">${r.frames.map(fig).join('')}${i === 3 ? rec : ''}</div>`).join('\n')}
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'remove-link-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('remove-link-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();
