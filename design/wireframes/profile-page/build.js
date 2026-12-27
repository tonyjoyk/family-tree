#!/usr/bin/env node
// Person page (S3) approval wireframes: before and after for the three improvements in
// _bmad-output/planning-artifacts/profile-page-recommendations.md (section 4, "Spec for the drawing").
// Writes one HTML file per frame into this folder, renders each to png/ at 2x, then builds
// png/compare-joy.png and png/compare-mini.png.
// Usage: node design/wireframes/profile-page/build.js
// Styles: ../../veedu/comps/veedu.css + ../beta-married-in/wire.css + profile.css.
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, pngDir = path.join(dir, 'png'), root = path.join(dir, '../../..');
fs.mkdirSync(pngDir, { recursive: true });

// ---------- helpers: reused from the married-in kit ----------
// The kit's build.js renders as soon as it is required, so we take only its helper block
// (from the icon table to "const screens = [];") and run that.
const kitSrc = fs.readFileSync(path.join(dir, '../beta-married-in/build.js'), 'utf8');
const kitStart = kitSrc.indexOf('const I = {'), kitEnd = kitSrc.indexOf('const screens = [];');
if (kitStart < 0 || kitEnd < kitStart) throw new Error('married-in kit changed: helper block not found');
const { I, ic, mark, status, tabs, av, prow, group, sep, trail, addRow } = new Function(
  kitSrc.slice(kitStart, kitEnd) + '\nreturn { I, ic, mark, status, tabs, av, prow, group, sep, trail, addRow };')();

// Icons the kit does not have, from design/veedu/build-comps.js.
I.cake = '<path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7zM4 16c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5M12 11V8M12 5.5v-1"/>';
I.lamp = '<path d="M12 3c1.8 2 2.5 3.2 2.5 4.5a2.5 2.5 0 0 1-5 0C9.5 6.2 10.2 5 12 3zM4 13h16c0 3.5-3 6-8 6s-8-2.5-8-6zM9 21h6"/>';
const mem = `<span class="tag mem">${ic('lamp')}In memory</span>`;

// ---------- page parts ----------
const brand = `<div class="brand">${mark}<span>Veedu</span></div>`;
// Today: Back, mark, right slot empty.
const topbarToday = `<div class="topbar"><div class="slot">${ic('back')}</div>${brand}<div class="slot"></div></div>`;
// After: "Edit" in the right slot. Screen readers hear "Edit Joy's details" (proposed rule 2.5).
const topbarEdit = (who) => `<div class="topbar"><div class="slot">${ic('back')}</div>${brand}<div class="tedit" role="button" aria-label="Edit ${who}’s details" data-callout="edit">${ic('edit')}<span>Edit</span></div></div>`;
// 200% text: trail collapses to Families › 1 more › Name (DESIGN.md, Spacing).
const trailBig = (who) => `<nav class="trail" style="padding-top:12px"><a>${ic('home')}Families</a>${sep}<a style="text-decoration:underline">1 more</a>${sep}<b>${who}</b></nav>`;
const fact = (label, value) => `<div class="fact">${ic('cake')}<div><small>${label}</small>${value}</div></div>`;
// Details at the top (Tony, 27 Dec 2026): one line per detail under the heading, icon 20 in inkMuted,
// label in body inkMuted, value in body 500 ink. A detail not added yet is left out (Edit adds it).
const detail = (icon, label, value) => `<div class="d">${ic(icon)}<p><span class="dl-l">${label}</span> <b>${value}</b></p></div>`;
const details = (...lines) => (lines.length ? `<div class="dl" data-callout="details">${lines.join('')}</div>` : '');
// Family row: person-row shape with the family's square avatar (radius 12).
const frow = (name, line, tint) => prow(name, line, tint).replace(`class="av ${tint} "`, `class="av ${tint} sq"`);

const joyRelatives = `
  ${group('Parents')}
  <div class="rows">${prow('Ouseph', 'Father · about 88', 'mint')}${prow('Mariakutty' + mem, 'Mother', 'slate')}</div>
  ${group('Wife')}
  <div class="rows">${prow('Mini', 'Wife · from the Chempakamattom family', 'blue')}</div>
  ${group('Children')}
  <div class="rows">${prow('Tony', 'Son · age 36', 'mint')}${prow('Tina', 'Daughter · age 33', 'mint')}</div>`;
const addRel = `<div class="rows" data-callout="add">${addRow('Add a relative', 'Parent, husband or wife, child, brother or sister')}</div>`;

// ---------- frames ----------
const frames = [];
const page = (id, title, caption, style, html) => {
  frames.push({ id, title, caption });
  fs.writeFileSync(path.join(dir, id + '.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veedu · ${title}</title><link rel="stylesheet" href="../../veedu/comps/veedu.css"><link rel="stylesheet" href="../beta-married-in/wire.css"><link rel="stylesheet" href="profile.css"></head>
<body><main class="frame long"${style ? ` style="${style}"` : ''}>
${html}
</main></body></html>
`);
};

// A. Today, as live (app/screenshots/beta-10-s3-person-joy.png), without the passing status line.
page('A-before-joy', 'S3 Joy, today', 'Today: the two big buttons are the darkest things on the page; the first relative is far down.', '', `${status}${topbarToday}
<div class="body">
  ${trail('Kokkad family', 'Joy')}
  <div class="ident">${av('Joy', 'mint', 'lg')}
    <div class="who"><h1 class="display">Joy</h1><p class="meta" style="margin-top:2px">Ouseph’s son</p>
      <p class="meta fl up"><a>Kokkad family</a></p><p class="meta fl down"><a>Also in the Chempakamattom family</a></p></div></div>
  <div class="facts">${fact('Birthday', '14 August 1964 · age 62')}</div>
  <div class="btn secondary" style="margin-top:16px">${ic('edit')}Edit Joy’s details</div>
  ${joyRelatives}
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add a relative</div>
  <div class="btn danger" style="margin-top:12px">Remove Joy from the tree</div>
</div>${tabs()}`);

// B and D. After. big = 200% text (--k:2), as miniPage(true) in the married-in kit.
const joyAfter = (big) => `${status}${topbarEdit('Joy')}
<div class="body end24">
  ${big ? trailBig('Joy') : trail('Kokkad family', 'Joy')}
  <div data-callout="head"><div class="ident">${av('Joy', 'mint', 'lg')}
    <div class="who"><h1 class="display">Joy</h1><p class="rl">Ouseph’s son</p><p class="meta fm">Kokkad family</p></div></div>
  ${details(detail('cake', 'Birthday', '14 August 1964 · age 62'))}</div>
  <div data-callout="rel">${joyRelatives}</div>
  <div class="addsep"></div>
  ${addRel}
  ${group('Families')}
  <div class="rows">${frow('Kokkad family', 'Born in this family', 'mint')}${frow('Chempakamattom family', 'Also in this family', 'blue')}</div>
</div>${tabs()}`;
page('B-after-joy', 'S3 Joy, proposed', 'Approved: name and birthday, then the relatives; Edit in the top bar; Add a relative is the last row.', '', joyAfter(false));

// C. After: Mini, not linked. Started from miniPage(false) in the married-in kit.
page('C-after-mini-not-linked', 'S3 Mini, not linked, proposed', 'Approved, Mini not linked: no birthday yet, so no details line; the outlined Link button is the only button.', '', `${status}${topbarEdit('Mini')}
<div class="body end24">
  ${trail('Kokkad family', 'Mini')}
  <div class="ident">${av('Mini', 'blue', 'lg')}
    <div class="who"><h1 class="display">Mini</h1><p class="meta fm">Chempakamattom family</p></div></div>
  <div class="lpanel" style="margin-top:24px">
    <p class="p">Mini is not linked to anyone in the Kokkad family yet.</p>
    <div class="btn secondary" style="margin-top:12px">${ic('link')}Link Mini to the Kokkad family</div>
  </div>
  <h2 class="group" style="margin-top:32px">Relatives</h2>
  <p class="meta">No relatives added yet.</p>
  <div style="margin-top:8px">${addRel}</div>
  ${group('Families')}
  <div class="rows">${frow('Chempakamattom family', 'Born in this family', 'blue')}${frow('Kokkad family', 'Not linked yet', 'mint')}</div>
</div>${tabs()}`);

// At 200% "Chempakamattom" is wider than the row's text column. A soft hyphen makes it break as
// "Chempaka-" / "mattom" instead of at an arbitrary letter (see README, "Looked off once drawn").
page('D-after-joy-200', 'S3 Joy, proposed, 200% text', 'Approved, 200% text: one column, everything wraps, nothing cut off.', '--k:2', joyAfter(true).replace(/Chempakamattom/g, 'Chempaka&shy;mattom'));

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const marks = {};
  for (const s of frames) {
    await p.goto('file://' + path.join(dir, s.id + '.html')); await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate(() => {
      const fr = document.querySelector('.frame'); const r = fr.getBoundingClientRect(); const out = [];
      if (document.documentElement.scrollWidth > window.innerWidth) out.push('sideways scroll: ' + document.documentElement.scrollWidth);
      for (const e of fr.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) out.push('wide: ' + e.className + ' ' + (e.textContent || '').trim().slice(0, 30));
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !e.classList.contains('frame')) out.push('clipped: ' + e.className);
      }
      // Targets: every row, button and the top-bar Edit must be at least 48 high (Edit also 72 wide).
      for (const e of fr.querySelectorAll('.prow,.btn,.tedit,.topbar .slot')) {
        const q = e.getBoundingClientRect();
        if (q.height < 47.5) out.push('small target: ' + e.className + ' ' + Math.round(q.height));
      }
      const te = fr.querySelector('.tedit'), br = fr.querySelector('.brand');
      if (te) { const a = te.getBoundingClientRect(), c = br.getBoundingClientRect(); if (a.width < 72) out.push('Edit narrower than 72'); if (a.left < c.right + 4) out.push('Edit touches the mark'); if (a.height > 56) out.push('Edit wrapped'); }
      const m = {};
      for (const e of fr.querySelectorAll('[data-callout]')) { const q = e.getBoundingClientRect(); m[e.dataset.callout] = { top: q.top - r.top, bottom: q.bottom - r.top, left: q.left - r.left, right: q.right - r.left }; }
      const first = fr.querySelector('.prow'); m.firstRow = first ? first.getBoundingClientRect().top - r.top : null;
      return { out, m, h: r.height };
    });
    if (res.out.length) console.log('WARN', s.id, res.out);
    marks[s.id] = res.m;
    await p.locator('.frame').screenshot({ path: path.join(pngDir, s.id + '.png') });
    console.log(s.id, '390x' + Math.round(res.h), 'first relative row at', Math.round(res.m.firstRow));
  }

  const css = `
@font-face{font-family:"Hanken Grotesk";font-weight:500;src:url(${root}/design/veedu/fonts/hanken-grotesk-latin-500-normal.woff2)}
@font-face{font-family:"Hanken Grotesk";font-weight:700;src:url(${root}/design/veedu/fonts/hanken-grotesk-latin-700-normal.woff2)}
*{box-sizing:border-box;margin:0}
body{background:#E9EBEF;font-family:"Hanken Grotesk",system-ui,sans-serif;color:#111;padding:48px 56px 56px;width:max-content}
header{display:flex;align-items:center;gap:14px}
header h1{font-size:34px;letter-spacing:-.8px}
header p{font-size:19px;font-weight:500;color:#4A4D55;margin-left:8px}
.pair{display:flex;align-items:flex-start;gap:120px;margin-top:32px}
figure{flex:none;width:390px;position:relative}
figure .lbl{font-size:22px;font-weight:700;margin-bottom:6px}
figure .sub{font-size:16px;font-weight:500;color:#4A4D55;margin-bottom:16px;min-height:22px}
figure img{display:block;width:390px;border-radius:24px;box-shadow:0 0 0 2px #D5D8DE,0 12px 30px rgba(17,17,17,.10);background:#fff}
.shot{position:relative}
.co{position:absolute;left:100%;margin-left:14px;width:10px;border:3px solid #1F5AE0;border-left:0;border-radius:0 8px 8px 0}
.co b{position:absolute;left:22px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;background:#1F5AE0;color:#fff;font-size:22px;font-weight:700;display:flex;align-items:center;justify-content:center}
ol{list-style:none;padding:0;margin-top:36px}
ol li{display:flex;gap:14px;align-items:flex-start;font-size:20px;line-height:1.4;font-weight:500;white-space:nowrap}
ol li+li{margin-top:14px}
ol li b.n{flex:none;width:32px;height:32px;border-radius:50%;background:#1F5AE0;color:#fff;font-size:18px;display:flex;align-items:center;justify-content:center;margin-top:-1px}
ol li strong{font-weight:700}
.note{font-size:16px;font-weight:500;color:#4A4D55;margin-top:24px;max-width:960px;line-height:1.4}`;
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const sheet = async (file, html) => {
    const tmp = path.join(pngDir, '.sheet.html'); fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`);
    const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 })).newPage();
    await sp.goto('file://' + tmp); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    await sp.locator('body').screenshot({ path: path.join(pngDir, file) }); fs.unlinkSync(tmp);
    console.log(file, 'written');
  };
  const bracket = (n, m, pad = 4) => `<div class="co" style="top:${Math.round(m.top - pad)}px;height:${Math.round(m.bottom - m.top + 2 * pad)}px"><b>${n}</b></div>`;
  const mb = marks['B-after-joy'];

  await sheet('compare-joy.png', `
<header>${logo}<h1>Joy’s page: today and approved</h1><p>Same people. Only the weight moves.</p></header>
<div class="pair">
  <figure><div class="lbl">Today</div><div class="sub">The buttons are the darkest things on the page.</div><div class="shot"><img src="A-before-joy.png"></div></figure>
  <figure><div class="lbl">Approved</div><div class="sub">Who Joy is, then the relatives.</div><div class="shot"><img src="B-after-joy.png">
    ${bracket(1, mb.edit)}${bracket(3, mb.head)}${bracket(2, mb.rel, 0)}${bracket(1, mb.add, 0)}</div></figure>
</div>
<ol>
  <li><b class="n">1</b><span><strong>Fewer buttons.</strong> “Edit” moves to the top corner, “Add a relative” is the last row, “Remove” goes inside Edit.</span></li>
  <li><b class="n">2</b><span><strong>Relatives next.</strong> Parents, wife and children sit right under Joy’s own details, with no buttons in between.</span></li>
  <li><b class="n">3</b><span><strong>A calmer heading.</strong> Name, how they are related, family and birthday, with no blue links. Families move to the bottom.</span></li>
</ol>`);

  await sheet('compare-mini.png', `
<header>${logo}<h1>Someone not linked yet: today and approved</h1></header>
<div class="pair" style="gap:72px">
  <figure><div class="lbl">Today</div><div class="sub">Live beta, shown with Rosamma.</div><div class="shot" style="padding-top:44px"><img style="width:375px" src="${root}/app/screenshots/beta-35-s3-not-linked.png"></div></figure>
  <figure><div class="lbl">Approved</div><div class="sub">Mini, from the Chempakamattom family.</div><div class="shot"><img src="C-after-mini-not-linked.png"></div></figure>
</div>
<ol>
  <li><span>The grey note and its “Link Mini to the Kokkad family” button are the only button on the page.</span></li>
  <li><span>No birthday added yet, so there is no details line; “Edit” adds one. It would sit right under her name, above the grey note.</span></li>
  <li><span>“Add a relative” is a row under “No relatives added yet.”, then her two families.</span></li>
</ol>
<p class="note">Today’s status line (“Rosamma is in the Kokkad family. Not linked yet.”) shows only right after that step, so it is not drawn.</p>`);

  await b.close();
})();
