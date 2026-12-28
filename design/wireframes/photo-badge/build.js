#!/usr/bin/env node
// Make the photo control noticeable (28 Dec 2026, feedback: "Wasn't clear how to add a photo", "Mom tapped the main photo to
// add a photo", "the confirm tick is not obvious", "tell apart the main photo and editing it"). Drawing only; no app code.
// Today (DESIGN.md "Avatar"): a 28 px white badge, 20 px ink camera, 1 px hairline ring, on the 72 px heading avatar.
//   A. A bigger badge (40 px visual, 48 px target), filled deep teal (#005F59) with a white camera and a 2 px white ring.
//   B. The same size, white with a deep-teal camera and a 2 px deep-teal ring (quieter).
//   C. A, and with no photo yet the empty avatar itself reads as the add target: a dashed deep-teal ring; a tap anywhere
//      on it opens the photo sheet. No "Add photo" words (Tony).
// The confirm step is shared: the photo sheet, then the cropper's black "Use this photo" (already a labelled button).
// Brand: deep teal #005F59 for actions (brand/README.md, playbook); signature teal #008D80 is not used for small marks on white.
// Same kit as ../edit-and-sticky/round2/build.js. Sample names only: Clara Paul, Parambil family.
// Usage: node design/wireframes/photo-badge/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-photo-badge-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { Clara: 'f', 'Paul Parambil': 'm', 'Lucy Paul': 'f', 'Mark Gomez': 'm' };
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
const AV = (name, tint, cls = '') => (G[name] ? `<div class="av ob g${G[name]} ${cls}">${fig(G[name])}</div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- page parts ----------', 'batch 1 kit') +
  cut(b1src, 'const list = ', 'const ph = ', 'batch 1 list') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, status, topbarEdit, tabs, group, trail, P, Q, rows, shead, sheetCss, css, pngSize };')(fs, path, b1dir, root, tmp, AV);
const { I, ic, status, topbarEdit, tabs, group, trail, P, Q, rows, shead, sheetCss, pngSize } = K;
const T = (s) => s.replace(/'/g, '’');
I.people = I.people || '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>';
I.camera = '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
I.image = '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5.5-5.5 4 4 2.5-2.5L20 18"/>';
I.trash = '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>';
I.minus = '<path d="M6 12h12"/>'; I.plus2 = '<path d="M6 12h12M12 6v12"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
// A drawn "photo" (not a real person): sky, hair, face, shoulders.
const PHOTO = `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="width:100%;height:100%;display:block">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD9E6"/><stop offset="1" stop-color="#E8E1D2"/></linearGradient></defs>
<rect width="100" height="100" fill="url(#sky)"/><path d="M0 78 Q30 66 50 70 T100 74 V100 H0z" fill="#9DB89A"/>
<ellipse cx="50" cy="45" rx="21" ry="24" fill="#3B2A22"/><ellipse cx="50" cy="49" rx="15" ry="18" fill="#C99A78"/>
<path d="M22 100 Q24 74 50 72 Q76 74 78 100z" fill="#B0466A"/><path d="M35 40 Q50 22 65 40 Q58 32 50 33 Q42 32 35 40z" fill="#3B2A22"/></svg>`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5;--deep:#005F59}
.frame{width:375px;height:812px}
.topbar{z-index:2;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
.ident{margin-top:4px}
.avw{position:relative;flex:none;width:72px;height:72px}
.avw .ph{width:72px;height:72px;border-radius:50%;overflow:hidden;box-shadow:inset 0 0 0 1px var(--hairline)}
.avw.dash::before{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px dashed var(--deep)}
.rl1{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);margin-top:4px;overflow-wrap:anywhere}
.rl1 .r{color:var(--ink);font-weight:600}
.dets{margin-top:16px}
.det{display:flex;align-items:flex-start;gap:8px;font-size:calc(17px*var(--k));line-height:1.45;padding:2px 0}
.det .ic{width:20px;height:20px;flex:none;color:var(--muted);margin-top:3px}
.det .fl{color:var(--muted)} .det .fv{font-weight:500}
.hline{height:1px;background:var(--hairline);margin:16px 0 0}
/* the badges: a 48 px target centred on the drawing */
.bt{position:absolute;width:48px;height:48px;display:flex;align-items:center;justify-content:center;z-index:2}
.bt .b{border-radius:50%;display:flex;align-items:center;justify-content:center}
.bt.today{right:-14px;bottom:-14px}.bt.today .b{width:28px;height:28px;background:#fff;border:1px solid var(--hairline)}.bt.today .ic{width:20px;height:20px}
.bt.big{right:-10px;bottom:-10px}.bt.big .b{width:40px;height:40px}.bt.big .ic{width:24px;height:24px}
.bt.a .b{background:var(--deep);color:#fff;box-shadow:0 0 0 2px #fff}
.bt.bq .b{background:#fff;color:var(--deep);box-shadow:inset 0 0 0 2px var(--deep)}
.touch{position:absolute;width:46px;height:46px;border-radius:50%;background:rgba(31,90,224,.22);border:2.5px solid var(--focus);z-index:20;pointer-events:none}
/* sheet rows */
.srow{display:flex;align-items:center;gap:14px;min-height:56px;border-top:1px solid var(--hairline);font-size:calc(17px*var(--k));font-weight:500}
.srow:last-child{border-bottom:1px solid var(--hairline)}
.srow .ic{width:24px;height:24px}
.srow.del{color:var(--danger)}
.shav{display:flex;align-items:center;gap:12px}
/* cropper */
.crop{position:relative;width:100%;aspect-ratio:1;max-width:335px;margin-top:16px;border-radius:8px;overflow:hidden;background:#222}
.crop .mask{position:absolute;inset:0;background:radial-gradient(circle closest-side at 50% 50%,transparent 91.5%,rgba(0,0,0,.55) 92%)}
.crop .ring{position:absolute;inset:4%;border-radius:50%;border:2px solid #fff}
.zoom{display:flex;align-items:center;gap:12px;margin-top:8px}
.zoom .rb{width:48px;height:48px;border:1.5px solid var(--ink);border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}
.zoom .tr{flex:1;height:6px;border-radius:3px;background:var(--hairline);position:relative}
.zoom .tr i{position:absolute;left:0;top:0;bottom:0;width:40%;background:var(--ink);border-radius:3px}
.zoom .tr b{position:absolute;left:40%;top:50%;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:#fff;border:1.5px solid var(--ink)}
/* viewer */
.viewer{position:absolute;inset:0;background:rgba(0,0,0,.96);z-index:8;display:flex;flex-direction:column}
.viewer .band{height:64px;margin-top:44px;display:flex;justify-content:flex-end;align-items:center;padding:0 8px;color:#fff}
.viewer .band .x{width:48px;height:48px;display:flex;align-items:center;justify-content:center}.viewer .band .ic{width:28px;height:28px}
.viewer .pic{width:343px;height:343px;margin:40px auto 0;border-radius:8px;overflow:hidden}
.viewer .chg{margin:32px 20px 0;min-height:56px;border:1.5px solid #fff;border-radius:8px;color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-size:17px;font-weight:600}
.viewer .chg .ic{width:20px;height:20px}
.frame[style*="--k:2"] .ident{flex-direction:column;align-items:flex-start}
</style>`;
const tap = 'data-touch';
// The heading avatar. v: 'today' | 'a' | 'b' | 'c'; photo: has a photo; t: where the finger is ('badge' | 'avatar').
const avatar = (v, photo, t) => {
  const pic = photo ? `<div class="ph">${PHOTO}</div>` : AV('Clara', '', 'lg');
  const badge = v === 'today' ? `<div class="bt today" role="button"${t === 'badge' ? ` ${tap}` : ''}><div class="b">${ic('camera')}</div></div>`
    : `<div class="bt big ${v === 'b' ? 'bq' : 'a'}" role="button" aria-label="${photo ? 'Edit Clara’s photo' : 'Add a photo of Clara'}"${t === 'badge' ? ` ${tap}` : ''}><div class="b">${ic('camera')}</div></div>`;
  return `<div class="avw${v === 'c' && !photo ? ' dash' : ''}" id="av"${t === 'avatar' ? ` ${tap}` : ''}>${pic}${badge}</div>`;
};
const page = (v, photo, o = {}) => `${status}${topbarEdit('Clara')}${o.status || ''}
<div class="body vs">
  ${trail('Parambil family', 'Clara')}
  <div class="ident" id="head">${avatar(v, photo, o.t)}<div class="who"><h1 class="display">Clara</h1>
  <p class="rl1"><span class="r">Paul Parambil’s daughter</span> · Parambil family</p></div></div>
  <div class="dets"><div class="det">${ic('people')}<span><span class="fl">Full name</span> <span class="fv">Clara Paul</span></span></div>
  <div class="det">${ic('cake')}<span><span class="fl">Birthday</span> <span class="fv">14 August · about 65</span></span></div></div>
  <div class="hline"></div>${rows(Q('Add a relative'))}
  ${group('Parents')}${rows(P('Paul Parambil', 'Father · about 92', ''), P('Lucy Paul', 'Mother', '', { mem: true }))}
</div>${tabs()}`;
const sheetFrame = (photo) => page('c', photo) + `<div class="scrim"></div><div class="sheet"><div class="handle"></div>
  <div class="shead"><div class="shav">${photo ? `<div style="width:48px;height:48px;border-radius:50%;overflow:hidden">${PHOTO}</div>` : AV('Clara', '')}<div class="heading">Clara’s photo</div></div><div class="x">${ic('close')}</div></div>
  <div style="margin-top:12px"><div class="srow" data-touch>${ic('camera')}Take photo</div><div class="srow">${ic('image')}Choose photo</div>${photo ? `<div class="srow del">${ic('trash')}Delete photo</div>` : ''}</div>
</div><div class="home-ind abs"></div>`;
const cropper = `${status}<div class="topbar"><div class="slot">${ic('back')}</div><div class="brand"><span>Veedu</span></div><div class="slot"></div></div>
<div class="body vs">
  <h1 class="title" style="padding-top:12px">Clara’s photo</h1>
  <p style="margin-top:8px;font-size:17px;line-height:1.45">Move the photo until Clara’s face is in the circle.</p>
  <div class="crop">${PHOTO}<div class="mask"></div><div class="ring"></div></div>
  <p style="margin-top:16px;font-size:16px;font-weight:600">Make it bigger or smaller</p>
  <div class="zoom"><div class="rb">${ic('minus')}</div><div class="tr"><i></i><b></b></div><div class="rb">${ic('plus2')}</div></div>
  <div class="btn primary" style="margin-top:24px" data-touch>Use this photo</div>
  <div class="btn text" style="margin-top:8px">Cancel</div>
</div>`;
const saved = `<div class="statusline ok" role="status">${ic('check')}<span>Saved Clara’s photo.</span></div>`;
const viewer = (withChange) => page('c', true) + `<div class="viewer"><div class="band"><div class="x">${ic('close')}</div></div><div class="pic">${PHOTO}</div>
  ${withChange ? `<div class="chg" data-touch>${ic('camera')}Change photo</div>` : ''}</div>`;

const ROWS = [
  { key: 'T', h: 'Today', sub: '28 px white badge, ink camera, hairline ring', tag: 'before', tagText: 'Today', frames: [
    { id: 'p0-no-photo', lbl: 'No photo', html: page('today', false), tabbed: true, note: 'The badge is small and grey-edged, and sits on a pale avatar: easy to miss.' },
    { id: 'p0-photo', lbl: 'Has a photo', html: page('today', true), tabbed: true, note: 'Over a photo it is a little clearer, but still small.' },
  ] },
  { key: 'A', h: 'A · Bigger, filled deep teal', sub: '40 px badge (48 px target), white camera, 2 px white ring; WhatsApp’s and Instagram’s filled “add” badge', tag: 'prop', tagText: 'A · Option', frames: [
    { id: 'pa-no-photo', lbl: 'No photo', html: page('a', false, { t: 'badge' }), tabbed: true, note: 'The one coloured action on the page. Deep teal on white 7.6:1, on the pink avatar 6.8:1; the white ring keeps it off the avatar.' },
    { id: 'pa-photo', lbl: 'Has a photo', html: page('a', true), tabbed: true, note: 'The same badge over the photo; the white ring keeps it apart from any photo colour.' },
  ] },
  { key: 'B', h: 'B · Bigger, white with a teal ring', sub: 'same size; deep-teal camera and 2 px deep-teal ring (the outlined style of Google Contacts’ edit badge)', tag: 'prop', tagText: 'B · Option', frames: [
    { id: 'pb-no-photo', lbl: 'No photo', html: page('b', false, { t: 'badge' }), tabbed: true, note: 'Quieter: white like today, but bigger and edged in teal (7.6:1). On a pale avatar it still reads as a separate button.' },
    { id: 'pb-photo', lbl: 'Has a photo', html: page('b', true), tabbed: true, note: 'Over a photo the white badge stands out more than A’s.' },
  ] },
  { key: 'C', h: 'C · A, and the empty avatar invites a tap', sub: 'a dashed deep-teal ring round an avatar with no photo (the empty “add photo” circle of Contacts and Instagram); no words', tag: 'rec', tagText: 'C · Recommended', frames: [
    { id: 'pc-no-photo', lbl: 'No photo', html: page('c', false, { t: 'avatar' }), tabbed: true, note: 'Tapping anywhere on the avatar, as Mom did, or on the badge, opens the photo sheet. The dashed ring says “something goes here”.' },
    { id: 'pc-photo', lbl: 'Has a photo', html: page('c', true), tabbed: true, note: 'With a photo the ring goes: a tap on the photo enlarges it, the badge changes it. Two different looks for two jobs.' },
    { id: 'pc-saved', lbl: 'Saved', html: page('c', true, { status: saved }), tabbed: true, note: '“Saved Clara’s photo.” in the status line, as today.' },
  ] },
  { key: 'S', h: 'The confirm step (the same for every option)', sub: 'the sheet, then the cropper’s black “Use this photo”; “Change photo” in the viewer is optional', tag: 'rec', tagText: 'All options', frames: [
    { id: 'ps-sheet', lbl: 'Photo sheet', html: sheetFrame(false), tabbed: true, note: '“Take photo” or “Choose photo”, as today.' },
    { id: 'ps-crop', lbl: 'Cropper', html: cropper, note: 'The confirm is already a labelled black button, “Use this photo”, never a bare tick. The tick Mom missed is likely Android’s own camera screen, which the app can’t change; see README.' },
    { id: 'ps-viewer', lbl: 'Optional: viewer', html: viewer(true), note: 'If she taps the photo to change it: an outlined “Change photo” under the enlarged photo opens the same sheet (WhatsApp’s photo viewer has Edit).' },
  ] },
  { key: 'Z', h: 'C at 200% text', sub: 'the avatar sits above the name; the badge and ring keep their size', tag: 'rec', tagText: 'C · Recommended', frames: [
    { id: 'pz-no-photo-200', lbl: 'No photo, 200%', html: page('c', false), tabbed: true, k: 2, scroll: { id: 'head', top: 8 }, note: 'Badge and ring are drawn sizes, not text: they stay 40 and 82 px; the name and lines wrap below.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames);
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP);
const html = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame${f.tabbed ? ' tabbed' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${withBrand(f.html)}</main></body></html>`;

(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of frames) {
    fs.writeFileSync(path.join(tmp, f.id + '.html'), html(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate((scroll) => {
      const vs = document.querySelector('.body.vs');
      if (scroll) { const e = document.getElementById(scroll.id); vs.scrollTop += e.getBoundingClientRect().top - vs.getBoundingClientRect().top - scroll.top; }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const t of fr.querySelectorAll('[data-touch]')) {
        const q = t.getBoundingClientRect(); let x = q.left + q.width / 2, y = q.top + q.height / 2;
        if (t.classList.contains('srow') || t.classList.contains('btn') || t.classList.contains('chg')) x = q.left + Math.min(q.width / 2, 120);
        const d = document.createElement('div'); d.className = 'touch';
        d.style.left = (x - r.left - 23) + 'px'; d.style.top = (y - r.top - 23) + 'px'; fr.appendChild(d);
      }
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.bt,.srow,.rb,.viewer .x,.shead .x,.prow,.qadd')) {
        const q = e.getBoundingClientRect(); if (!q.height) continue;
        if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`);
      }
      return o;
    }, f.scroll);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }
  const logo = `<img src="file://${path.join(root, 'brand/marks/veedu-mark-colour.svg')}" alt="" style="width:44px;height:44px">`;
  const figure = (f, r) => `<figure style="width:375px"><div class="${r.tag}">${r.tagText}</div><div class="lbl">${T(f.lbl)}</div><div class="cap">${T(f.note)}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const TABLE = [
    ['', 'Today', 'A · Filled teal', 'B · White, teal ring', 'C · A + inviting empty avatar'],
    ['Badge', '28 px white, ink camera', '40 px deep teal, white camera, white ring', '40 px white, teal camera, teal ring', 'As A'],
    ['Contrast (badge edge vs page / avatar)', 'Hairline ring 1.25:1', '7.6:1 / 6.8:1', '7.6:1 / 6.8:1 (the ring)', '7.6:1; dashed ring 7.6:1'],
    ['Target', '48 (drawing 28)', '48 (drawing 40)', '48 (drawing 40)', '48 badge + the whole 72 avatar when empty'],
    ['Answers “Mom tapped the photo”', 'Silently (empty avatar opens the sheet)', 'Same', 'Same', 'Yes, and the ring shows it'],
    ['Tells photo apart from editing', 'Weakly', 'Yes: colour', 'Yes: ring', 'Yes: colour, and the ring only when empty'],
    ['Build effort', '-', 'Very small (badge style)', 'Very small', 'Small (badge + empty-state ring)'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const sheet = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2:first-of-type{margin-top:36px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2000px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>Make the photo button noticeable: three options</h1></header>
<p class="idea" style="max-width:1900px">${T('Feedback: it wasn’t clear how to add a photo; Mom tapped the photo itself; the confirm tick wasn’t obvious; the photo and editing it should look different. Each option makes the one photo control on the person page bigger and gives it the brand’s deep teal (#005F59, the action colour). No new words (Tony). Clara Paul, Parambil family; the photo is a drawing. True size, 375 wide.')}</p>
${ROWS.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map((f) => figure(f, r)).join('')}</div>`).join('\n')}
<h2>Compared</h2>${table}
<p class="note" style="max-width:1900px;margin-top:28px">${T('<b>Recommendation: C.</b> A’s filled deep-teal badge is the one coloured action on the page and can’t be missed; with no photo yet, a dashed teal ring round the avatar shows that the circle itself is where the photo goes, and a tap anywhere on it opens the sheet, which is what Mom tried. With a photo the ring goes, so the photo (tap to enlarge) and the badge (tap to change) look different.<br>The confirm is already the black “Use this photo”. Add the viewer’s “Change photo” only if testing shows people still tap the photo to change it.')}</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, sheet);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'photo-badge-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('photo-badge-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true });
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();
