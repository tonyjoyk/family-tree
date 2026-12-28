#!/usr/bin/env node
// After the shutter: the "tick" seniors can't see (28 Dec 2026). Drawing only; no app code.
// "Take photo" uses <input type=file capture="environment"> (app/src/beta/photo/PhotoFlow.tsx): the screen after the
// shutter is the PHONE's own camera app, with its small tick and cross, which the app can't restyle. Only then does our
// cropper ("Clara's photo", PhotoCropper.tsx) appear.
//   1. Keep the phone's camera, but prepare her: a short step before it opens, with a large picture of the tick.
//   2. Our own camera in the app (getUserMedia): a big live view and big "Take photo" / "Use this photo" / "Take again".
//   3. "Choose photo" first (the gallery has no shutter and no tick), "Take photo" second; and a clearer cropper.
// Same kit, avatars and test portrait as ./build.js; writes only png/cam-*.png and png/cam-overview.png.
// Usage: node design/wireframes/photo-badge/cam.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-photo-cam-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.startsWith('cam') && f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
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
// The photo: the app's own e2e test portrait (app/e2e/fixtures/synthetic-portrait.jpg, synthetic, not a person),
// cropped to fill (object-fit: cover, centred on the face) as the app's cropper and circle do.
const PHOTO = `<img src="file://${path.join(root, 'app/e2e/fixtures/synthetic-portrait.jpg')}" alt="" aria-hidden="true" style="width:100%;height:100%;object-fit:cover;object-position:50% 40%;display:block">`;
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

// ---------- camera frames ----------
const CAM_CSS = `<style>
.syscam{position:absolute;inset:0;background:#000;color:#fff;display:flex;flex-direction:column;z-index:9;font-family:system-ui,-apple-system,sans-serif}
.syscam .st{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 24px 0 28px;font-weight:600;font-size:15px}
.syscam .shot{flex:1;display:flex;align-items:center;justify-content:center}.syscam .shot>div{width:375px;height:500px}
.syscam .bar{height:120px;display:flex;align-items:center;justify-content:space-between;padding:0 44px}
.syscam .bar .ic{width:26px;height:26px;stroke-width:2.2}
.sysnote{position:absolute;left:12px;right:12px;top:56px;z-index:10;background:#FFF6D6;color:#111;border-radius:8px;padding:8px 12px;font-size:14px;line-height:1.35;font-family:"Hanken Grotesk",system-ui}
.live{position:relative;width:100%;aspect-ratio:3/4;max-height:420px;border-radius:8px;overflow:hidden;background:#222;margin-top:12px}
.live .guide{position:absolute;left:10%;right:10%;top:12%;aspect-ratio:1;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 999px rgba(0,0,0,.35)}
.btn.big{min-height:64px;font-size:calc(19px*var(--k))}
.btn.big .ic{width:min(calc(24px*var(--k)),36px);height:min(calc(24px*var(--k)),36px)}
.prep{margin:20px auto 0;width:300px;height:170px;border-radius:12px;background:#000;position:relative;overflow:hidden}
.prep .pv{position:absolute;left:0;right:0;top:0;height:110px;opacity:.6}
.prep .row{position:absolute;left:0;right:0;bottom:0;height:60px;display:flex;align-items:center;justify-content:space-between;padding:0 40px;color:#fff}
.prep .row .ic{width:28px;height:28px}
.prep .tickhl{position:absolute;right:26px;bottom:4px;width:56px;height:52px;border-radius:50%;border:3px solid #FFD23F}
.perm{position:absolute;left:24px;right:24px;top:300px;z-index:10;background:#fff;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.35);padding:20px;font-family:system-ui,-apple-system,sans-serif}
.perm p{font-size:16px;line-height:1.4}.perm .bs{display:flex;justify-content:flex-end;gap:20px;margin-top:16px;color:#1F5AE0;font-weight:600;font-size:15px}
</style>`;
const bar0 = `<div class="topbar"><div class="slot">${ic('back')}</div><div class="brand"><span>Veedu</span></div><div class="slot"></div></div>`;
// The phone's own review screen after the shutter (Android-style), drawn generically: not ours.
const system = (note) => page('c', false) + `<div class="syscam"><div class="st"><span>9:41</span><span></span></div><div class="shot"><div>${PHOTO}</div></div>
  <div class="bar">${ic('close')}<span style="font-size:15px;opacity:.8">Retake</span>${ic('check')}</div></div>${note ? `<div class="sysnote">${note}</div>` : ''}`;
// Our cropper. o.again: the outlined second button; o.big: 64 px buttons; o.tap: finger on Use this photo.
const crop = (o = {}) => `${status}${bar0}
<div class="body vs">
  <h1 class="title" style="padding-top:12px" id="ct">Clara’s photo</h1>
  <p style="margin-top:8px;font-size:calc(17px*var(--k));line-height:1.45">Move the photo until Clara’s face is in the circle.</p>
  <div class="crop" style="${o.short ? 'max-width:240px;margin-left:auto;margin-right:auto' : ''}">${PHOTO}<div class="mask"></div><div class="ring"></div></div>
  <p style="margin-top:12px;font-size:calc(16px*var(--k));font-weight:600">Make it bigger or smaller</p>
  <div class="zoom"><div class="rb">${ic('minus')}</div><div class="tr"><i></i><b></b></div><div class="rb">${ic('plus2')}</div></div>
  <div class="btn primary${o.big ? ' big' : ''}" style="margin-top:20px" id="use"${o.tap ? ' data-touch' : ''}>${o.big ? ic('check') : ''}Use this photo</div>
  ${o.again ? `<div class="btn secondary${o.big ? ' big' : ''}" style="margin-top:8px">${ic('camera')}${o.again}</div>` : ''}
  <div class="btn text" style="margin-top:8px">Cancel</div><div style="height:40px"></div>
</div>`;
// 1. The step before the camera opens.
const prepStep = `${status}${bar0}
<div class="body vs">
  <h1 class="title" style="padding-top:12px">Clara’s photo</h1>
  <p style="margin-top:12px;font-size:calc(19px*var(--k));line-height:1.45;font-weight:500">The phone’s camera will open. After the photo, tap ✓ to use it.</p>
  <div class="prep"><div class="pv">${PHOTO}</div><div class="row">${ic('close')}${ic('check')}</div><div class="tickhl"></div></div>
  <p style="margin-top:12px;font-size:calc(16px*var(--k));color:var(--muted);text-align:center">The ✓ is at the bottom, on the right.</p>
  <div class="btn primary big" style="margin-top:24px" data-touch>${ic('camera')}Open the camera</div>
  <div class="btn text" style="margin-top:8px">Cancel</div>
</div>`;
// 2. Our own camera.
const inApp = (review) => `${status}${bar0}
<div class="body vs">
  <h1 class="title" style="padding-top:12px">Clara’s photo</h1>
  <div class="live">${PHOTO}${review ? '' : '<div class="guide"></div>'}</div>
  ${review ? `<div class="btn primary big" style="margin-top:16px" data-touch>${ic('check')}Use this photo</div><div class="btn secondary big" style="margin-top:8px">${ic('camera')}Take again</div>`
    : `<div class="btn primary big" style="margin-top:16px" data-touch>${ic('camera')}Take photo</div><div class="btn text" style="margin-top:8px">Cancel</div>`}
</div>`;
const permission = inApp(false) + `<div class="scrim" style="z-index:9"></div><div class="perm"><p><b>veedu-family.vercel.app</b> wants to use your camera</p><div class="bs"><span>Block</span><span>Allow</span></div></div>`;
// 3. The sheet with Choose photo first.
const sheet3 = page('c', false) + `<div class="scrim"></div><div class="sheet"><div class="handle"></div>
  <div class="shead"><div class="shav">${AV('Clara', '')}<div class="heading">Clara’s photo</div></div><div class="x">${ic('close')}</div></div>
  <div style="margin-top:12px"><div class="srow" data-touch>${ic('image')}Choose photo</div><div class="srow">${ic('camera')}Take photo</div></div>
</div><div class="home-ind abs"></div>`;

const ROWS = [
  { key: 'T', h: 'Audit: today', sub: 'the phone’s camera, then our cropper', tag: 'before', tagText: 'Today', frames: [
    { id: 'cam0-system', lbl: 'The phone’s camera, after the shutter', html: system('Not ours: the phone’s own camera app. Small ✓ and ✗ in white on black; no words. We can’t change it.'), note: 'The ✓ is about 26 px, white on black, unlabelled, in a corner; on some phones it is a word (“OK”, “Use photo”) or a tick in a circle. This is the step she got stuck on.' },
    { id: 'cam0-crop', lbl: 'Our cropper today', html: crop({}), note: 'Already a full-width labelled black “Use this photo” (56 px). Missing: a way to take it again; “Cancel” doesn’t say what it cancels.' },
  ] },
  { key: '1', h: '1 · Keep the phone’s camera, prepare her first', sub: 'a short step before the camera opens, with a large picture of the tick (the coach step before a system screen in banking and ID apps)', tag: 'prop', tagText: '1 · Option', frames: [
    { id: 'cam1-prep', lbl: 'Before the camera', html: prepStep, note: 'One line and a large drawing of where the ✓ is, then “Open the camera”. Shown the first two times she takes a photo, then not again (remembered on this phone).' },
    { id: 'cam1-system', lbl: 'The phone’s camera', html: system(''), note: 'Unchanged, but now she knows to look for the ✓ at the bottom right. The drawing can only be generic: each phone’s camera differs.' },
    { id: 'cam1-crop', lbl: 'Our cropper', html: crop({ big: true, again: 'Take again', tap: true }), note: 'The improved cropper (as in 3).' },
  ] },
  { key: '2', h: '2 · Our own camera in the app', sub: 'getUserMedia: a live view and big buttons; no phone camera screen at all', tag: 'prop', tagText: '2 · Option', frames: [
    { id: 'cam2-permission', lbl: 'First time: permission', html: permission, note: 'The browser asks once for the camera, in its own words; we can’t change it. A refusal needs a way back to “Choose photo”.' },
    { id: 'cam2-live', lbl: 'Live view', html: inApp(false), note: 'A large live view with the circle guide, and one 64 px black “Take photo”. The back camera.' },
    { id: 'cam2-review', lbl: 'After the shutter', html: inApp(true), note: 'Big “Use this photo” (black, 64 px) and “Take again” (outlined, 64 px). Then the cropper, or crop straight from the circle guide.' },
  ] },
  { key: '3', h: '3 · “Choose photo” first, and a clearer cropper', sub: 'the gallery has no shutter and no tick; the camera stays as the second row', tag: 'rec', tagText: '3 · Recommended', frames: [
    { id: 'cam3-sheet', lbl: 'Photo sheet', html: sheet3, tabbed: true, note: 'Most family photos are already on the phone (WhatsApp forwards). Choose photo comes first; Take photo second.' },
    { id: 'cam3-crop', lbl: 'Cropper, improved', html: crop({ big: true, again: 'Take again', tap: true }), note: '“Use this photo” stays the one black button, now 64 px with a tick; “Take again” (“Choose another” after the gallery) under it, outlined; “Cancel” last.' },
    { id: 'cam3-crop-200', lbl: 'Cropper at 200%', html: crop({ big: true, again: 'Take again', short: true }), k: 2, scroll: { id: 'use', top: 140 }, note: 'The crop area shrinks so the buttons stay in reach; buttons grow and wrap, full width, stacked.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames);
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP);
const html = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}${CAM_CSS}</head>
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
    ['', '1 · Prepare her', '2 · Our own camera', '3 · Choose photo first'],
    ['Pattern', 'A coach step before a system screen (banking, ID-check apps)', 'In-app camera (WhatsApp, banking cheque capture)', 'Gallery first (WhatsApp profile photo offers Gallery and Camera)'],
    ['Fixes the tiny ✓', 'Explains it; the ✓ is still small', 'Removes it: our 64 px buttons', 'Avoids it on the gallery path'],
    ['Taps to a photo (camera)', '+1 (the first two times)', 'Same as today', 'Same as today'],
    ['New risks', 'One more screen; the drawing can’t match every phone', 'Permission prompt; refusals; quirks on old phones; the home-screen app on iOS may ask again', 'None new'],
    ['Browser support', 'All', 'iOS Safari 11+, Chrome Android; needs HTTPS (we have it)', 'All'],
    ['Build effort', 'S', 'L (camera, permission, errors, tests on real phones)', 'S (row order) + S (cropper buttons)'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const sheet = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2:first-of-type{margin-top:36px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2000px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>After the shutter: the tick seniors can’t see</h1></header>
<p class="idea" style="max-width:1900px">${T('“Take photo” opens the phone’s own camera (a file input with capture). After the shutter, the phone shows its own review screen with a small ✓ and ✗, which the app can’t restyle; only then does our cropper appear. Three ways to deal with it, and a clearer cropper for all three. Clara Paul; the photo is the app’s synthetic test portrait. True size, 375 wide.')}</p>
${ROWS.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map((f) => figure(f, r)).join('')}</div>`).join('\n')}
<h2>Compared</h2>${table}
<p class="note" style="max-width:1900px;margin-top:28px">${T('<b>Recommendation: 3 now, with 1 for the camera path.</b> Put “Choose photo” first (no shutter, no tick) and make our cropper’s buttons large: one 64 px black “Use this photo”, an outlined “Take again”, “Cancel” last. For people who do take a photo, show 1’s short step the first two times. Build 2 (our own camera) only if testing shows people still get stuck: it removes the phone’s screen entirely but costs the most and brings a permission prompt.')}</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, sheet);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'cam-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('cam-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true });
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();
