#!/usr/bin/env node
'use strict';
/**
 * Records the website's looping clips from the real Veedu app, on a LOCAL server, with the sample
 * Parambil family (website/tools/sample-family.js). Never point it at the live site.
 *
 *   cd app && npx expo export --platform web --output-dir <scratch>/dist-web
 *   node scripts/dev-server.js --port 8821 --dist <scratch>/dist-web --data <scratch>/data-web
 *   BASE_URL=http://127.0.0.1:8821 node ../website/tools/record-clips.js [--only search,dates]
 *
 * For each clip it writes website/media/<clip>.mp4, <clip>.webm and <clip>.png (the poster, shown
 * instead of the video when someone asks for less motion). Phone size 390 x 844, recorded at 2x and
 * encoded 540 px wide, no sound. Needs /usr/bin/ffmpeg with libx264 and libvpx-vp9.
 * Also writes website/media/large-text.png: the family page at 200% text.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const APP = path.resolve(__dirname, '..', '..', 'app');
process.env.BASE_URL ||= 'http://127.0.0.1:8821';
const h = require(path.join(APP, 'e2e', 'helpers'));
const { makeSampleTree } = require('./sample-family');

if (h.LIVE || !/^http:\/\/(127\.0\.0\.1|localhost)/.test(process.env.BASE_URL)) {
  console.error('record-clips.js only runs against a local server.');
  process.exit(1);
}

const MEDIA = path.resolve(__dirname, '..', 'media');
const RAW = fs.mkdtempSync(path.join(process.env.CLIPS_TMP || os.tmpdir(), 'veedu-clips-'));
const VIEW = { width: 390, height: 844 };
const SCALE = 2;
const OUT_W = 540;
const SHOWN_HOST = 'veeduapp.vercel.app';

// ---------------------------------------------------------------- page helpers

/** Runs in the page: a soft circle where a tap lands, and the local address shown as the real one. */
function pageScript(host) {
  window.__tap = (x, y) => {
    const d = document.createElement('div');
    d.setAttribute('aria-hidden', 'true');
    d.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(17,17,17,.16);border:2px solid rgba(17,17,17,.38);pointer-events:none;z-index:2147483647;transform:scale(.6);opacity:1;transition:transform .45s ease-out,opacity .6s ease-out .15s`;
    document.documentElement.appendChild(d);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      d.style.transform = 'scale(1.15)';
      d.style.opacity = '0';
    }));
    setTimeout(() => d.remove(), 900);
  };
  const local = location.host;
  const fix = (root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.includes(local)) n.nodeValue = n.nodeValue.split(local).join(host);
  };
  new MutationObserver(() => document.body && fix(document.body)).observe(document, { subtree: true, childList: true, characterData: true });
}

function kit(page) {
  const vis = (loc) => loc.filter({ visible: true }).last();
  const k = {
    page,
    wait: (ms) => page.waitForTimeout(ms),
    async tap(loc) {
      const el = vis(loc);
      await el.waitFor({ state: 'visible', timeout: 15000 });
      await el.scrollIntoViewIfNeeded();
      const b = await el.boundingBox();
      const x = b.x + Math.min(b.width / 2, 120);
      const y = b.y + b.height / 2;
      await page.mouse.move(x, y, { steps: 8 });
      await page.evaluate(([px, py]) => window.__tap(px, py), [x, y]);
      await k.wait(220);
      await page.mouse.click(x, y);
    },
    button: (name) => page.getByRole('button', { name, exact: true }),
    tab: (name) => page.getByRole('tab', { name, exact: true }),
    async type(text) {
      await page.keyboard.type(text, { delay: 150 });
    },
    /** Scroll by `dy` CSS px in small steps, so it reads as a calm swipe. */
    async scroll(dy, steps = 18) {
      await page.mouse.move(VIEW.width / 2, VIEW.height / 2);
      for (let i = 0; i < steps; i++) {
        await page.mouse.wheel(0, dy / steps);
        await k.wait(28);
      }
      await k.wait(250);
    },
    async see(text) {
      await vis(page.getByText(text)).waitFor({ state: 'visible', timeout: 15000 });
    },
    poster: null,
    async takePoster() {
      await page.mouse.move(-10, -10);
      k.poster = await page.screenshot();
    },
  };
  return k;
}

// ---------------------------------------------------------------- clips

const CLIPS = {
  /** Find anyone by name: Search, type a full name, open the person. */
  async search(k, t) {
    // Starts on Search itself (website audit M5): the clip never opens on the home page.
    await k.page.goto(`${h.BASE}/t/${t.key}/search`);
    await k.see('Type a name or a family name.');
    return async () => {
      await k.wait(1200);
      await k.type('Joseph');
      await k.see(/^Josekutty$/);
      await k.wait(1300);
      await k.takePoster();
      await k.tap(k.page.getByRole('button', { name: /^Josekutty, / }));
      await k.page.getByRole('button', { name: "Edit Josekutty's details" }).filter({ visible: true }).waitFor();
      await k.wait(2200);
    };
  },

  /** A person's page: parents, wife, children, brothers and sisters; tap a son to go on. */
  async person(k, t) {
    await k.page.goto(`${h.BASE}/t/${t.key}/person/thomas`);
    await k.page.getByRole('button', { name: "Edit Thomas's details" }).filter({ visible: true }).waitFor();
    return async () => {
      await k.wait(400);
      await k.takePoster();
      await k.wait(1300);
      await k.scroll(330);
      await k.wait(1300);
      await k.tap(k.page.getByRole('button', { name: /^Anil\. Son/ }));
      await k.page.getByRole('button', { name: "Edit Anil's details" }).filter({ visible: true }).waitFor();
      await k.wait(1400);
      await k.scroll(260);
      await k.wait(1600);
    };
  },

  /** The family page: eldest first, lines from parents to children, a folded line opened. */
  async family(k, t) {
    await k.page.goto(`${h.BASE}/t/${t.key}/family/${t.P}`);
    await k.see('Eldest first');
    return async () => {
      await k.wait(400);
      await k.takePoster();
      await k.wait(1400);
      await k.tap(k.button("Thomas's children: Anil, Divya and Rahul. Show all 3."));
      await k.wait(1500);
      await k.scroll(300);
      await k.wait(1400);
      await k.scroll(320);
      await k.wait(1600);
    };
  },

  /** Add a relative: Paul's page, add a daughter, the app checks the tree first, then a new person. */
  async add(k, t) {
    await k.page.goto(`${h.BASE}/t/${t.key}/person/paul`);
    await k.page.getByRole('button', { name: "Edit Paul's details" }).filter({ visible: true }).waitFor();
    return async () => {
      await k.wait(800);
      await k.tap(k.button('Add a child of Paul'));
      await k.see("Paul's son or daughter");
      await k.wait(1200);
      await k.type('Maya');
      await k.see('No one called "Maya" yet.');
      await k.wait(900);
      await k.tap(k.page.getByRole('button', { name: /^Add Maya as a new person/ }));
      await k.wait(900);
      await k.tap(k.page.getByRole('radio', { name: 'Woman', exact: true }));
      await k.see("Maya will be Paul's daughter.");
      await k.wait(900);
      await k.takePoster();
      await k.tap(k.button('Save'));
      await k.see("Added Maya as Paul's daughter.");
      await k.wait(2400);
    };
  },

  /** Dates: birthdays and ormmas in the next 12 months, soonest first. */
  async dates(k, t) {
    // Starts on Dates itself (website audit M5).
    await k.page.goto(`${h.BASE}/t/${t.key}/dates`);
    await k.see('Birthdays and ormmas in the next 12 months.');
    return async () => {
      await k.takePoster();
      await k.wait(1400);
      await k.scroll(420, 24);
      await k.wait(1400);
      await k.scroll(420, 24);
      await k.wait(1600);
    };
  },

  /** Share: the link and the family code. */
  async share(k, t) {
    // Starts on Share itself and lasts over 7 s, so a slow reader can read the code (website audit M5).
    await k.page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: h.BASE });
    await k.page.goto(`${h.BASE}/t/${t.key}/share`);
    await k.see('Share the family tree');
    return async () => {
      await k.takePoster();
      await k.wait(2600);
      await k.tap(k.button('Copy link'));
      await k.see('Link copied');
      await k.wait(4200);
    };
  },

  /** Join on another phone: find the family by name, type its code, open the tree. */
  async join(k, t) {
    await k.page.goto(`${h.BASE}/`);
    await k.button('Join a family tree').filter({ visible: true }).waitFor();
    return async () => {
      await k.wait(900);
      await k.tap(k.button('Join a family tree'));
      await k.page.getByLabel('Family name', { exact: true }).filter({ visible: true }).waitFor();
      await k.wait(500);
      await k.type('Parambil');
      await k.tap(k.page.getByRole('button', { name: /^Parambil family/ }));
      await k.page.getByLabel('Family code', { exact: true }).filter({ visible: true }).first().waitFor();
      await k.wait(700);
      await k.type(t.code);
      await k.wait(700);
      await k.takePoster();
      await k.tap(k.button('Open the tree'));
      await k.see('Parambil family tree');
      await k.wait(2200);
    };
  },
};

// ---------------------------------------------------------------- recording and encoding

const ff = (args) => execFileSync('/usr/bin/ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { maxBuffer: 1 << 26 });

/**
 * Encode the screencast frames (PNG, device pixels, each shown until the next one arrived) from
 * `start` to `end` (seconds on the frames' own clock) into MP4 and WebM, plus the poster.
 */
function encode(name, frames, start, end, poster) {
  const dir = path.join(RAW, name);
  let first = frames.findIndex((f) => f.t > start);
  first = first < 0 ? frames.length - 1 : Math.max(0, first - 1);
  const used = frames.slice(first);
  const lines = [];
  used.forEach((f, i) => {
    const from = Math.max(f.t, start);
    const to = i + 1 < used.length ? used[i + 1].t : end;
    if (to - from <= 0.001) return;
    lines.push(`file '${f.file}'`, `duration ${(to - from).toFixed(3)}`);
  });
  lines.push(`file '${used[used.length - 1].file}'`); // the concat demuxer needs the last file twice
  const list = path.join(dir, 'frames.txt');
  fs.writeFileSync(list, `${lines.join('\n')}\n`);
  const vf = `fps=30,scale=${OUT_W}:-2:flags=lanczos`;
  const input = ['-f', 'concat', '-safe', '0', '-i', list, '-vf', vf, '-an'];
  ff([...input, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(MEDIA, `${name}.mp4`)]);
  ff([...input, '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', '-pix_fmt', 'yuv420p', path.join(MEDIA, `${name}.webm`)]);
  const big = path.join(dir, 'poster.png');
  fs.writeFileSync(big, poster);
  ff(['-i', big, '-vf', `scale=${OUT_W}:-2:flags=lanczos`, path.join(MEDIA, `${name}.png`)]);
  return end - start;
}

/** Playwright's own video records at 1x; the screencast gives frames at the device's pixels. */
async function screencast(page, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let n = 0;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const file = path.join(dir, `f${String(n++).padStart(5, '0')}.png`);
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    frames.push({ file, t: metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined);
  });
  await cdp.send('Page.startScreencast', { format: 'png', maxWidth: VIEW.width * SCALE, maxHeight: VIEW.height * SCALE, everyNthFrame: 1 });
  return {
    frames,
    async stop() {
      await cdp.send('Page.stopScreencast').catch(() => undefined);
    },
  };
}

const nowSec = (page) => page.evaluate(() => Date.now() / 1000);

async function record(browser, name, tree) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: SCALE });
  await context.addInitScript(pageScript, SHOWN_HOST);
  const page = await context.newPage();
  const k = kit(page);
  const run = await CLIPS[name](k, tree);
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
  await k.wait(600);
  const cast = await screencast(page, path.join(RAW, name));
  // Nudge one repaint so the first frame arrives at once; the screencast clock is wall time in seconds.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
  await k.wait(300);
  const start = await nowSec(page);
  await run();
  const end = await nowSec(page);
  await cast.stop();
  await context.close();
  const dur = encode(name, cast.frames, start, end, k.poster);
  const size = (f) => `${(fs.statSync(path.join(MEDIA, f)).size / 1024).toFixed(0)} KB`;
  console.log(`${name}: ${dur.toFixed(1)} s, ${cast.frames.length} frames, mp4 ${size(`${name}.mp4`)}, webm ${size(`${name}.webm`)}, poster ${size(`${name}.png`)}`);
}

async function largeText(browser, tree) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: SCALE });
  const page = await context.newPage();
  await page.goto(`${h.BASE}/t/${tree.key}/person/thomas?textScale=2`);
  await page.getByRole('button', { name: "Edit Thomas's details" }).filter({ visible: true }).waitFor();
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
  await page.waitForTimeout(800);
  // End the picture on a whole row (website audit, later item 10): scroll until Varghese's row sits just above the tab bar.
  const row = page.getByRole('button', { name: /^Varghese, in memory\. Father/ }).filter({ visible: true }).first();
  const tabs = page.getByRole('tablist').filter({ visible: true }).first();
  const rb = await row.boundingBox();
  const tb = await tabs.boundingBox();
  if (rb && tb) {
    await page.mouse.move(VIEW.width / 2, VIEW.height / 2);
    await page.mouse.wheel(0, rb.y + rb.height - (tb.y - 12));
    await page.waitForTimeout(600);
  }
  const big = path.join(RAW, 'large-text.png');
  await page.screenshot({ path: big });
  ff(['-i', big, '-vf', `scale=${OUT_W}:-2:flags=lanczos`, path.join(MEDIA, 'large-text.png')]);
  await context.close();
  console.log('large-text: poster only');
}

(async () => {
  fs.mkdirSync(MEDIA, { recursive: true });
  const i = process.argv.indexOf('--only');
  const only = i > 0 ? process.argv[i + 1].split(',') : null;
  const names = Object.keys(CLIPS).filter((n) => !only || only.includes(n));
  const browser = await h.launch();
  // One tree for the read-only clips; "add" changes the tree, so it runs last.
  const tree = await makeSampleTree(h);
  try {
    for (const n of names.filter((x) => x !== 'add')) await record(browser, n, tree);
    if (!only || only.includes('large-text')) await largeText(browser, tree);
    if (names.includes('add')) await record(browser, 'add', tree);
  } finally {
    await browser.close();
    await h.deleteTree(tree).catch(() => undefined);
    fs.rmSync(RAW, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
