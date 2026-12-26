#!/usr/bin/env node
// Builds each route's index.html from:
//   shared/board.template.html   page shell
//   shared/screens.template.html the seven phone screens (one copy, shared by all routes)
//   route-x/route.json           { class, title, letter, name, brand }
//   route-x/content.html         the board sections (route-specific copy and markup)
//   route-x/assets/*.svg         inlined with {{svg:assets/file.svg}}
// Placeholders usable in content.html:
//   {{r:key}}                    a value from route.json
//   {{svg:assets/x.svg}}         inline the SVG (optional |class=foo|width=160|height=160)
//   {{phone:A1}}                 a scaled phone frame (A1 A5 A7 D2 E3 A9 E2)
// Usage: node design/moodboards/build.js [filter]    e.g. node build.js route-a
const fs = require('fs');
const path = require('path');
const root = __dirname;
const filter = process.argv[2] || '';

const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 3 + 1;

function loadScreens() {
  const src = fs.readFileSync(path.join(root, 'shared/screens.template.html'), 'utf8');
  const map = {};
  const re = /<!--@screen (\w+) ?([^>]*?)-->\n([\s\S]*?)<!--@end-->/g;
  let m;
  while ((m = re.exec(src))) {
    let html = m[3].replace(/(<span class="avatar[^"]*"[^>]*?) data-name="([^"]*)"/g, (a, pre, name) => `${pre} data-name="${name}" data-t="${hash(name)}"`);
    map[m[1]] = { cls: m[2].trim(), html: html.trim() };
  }
  return map;
}

function inlineSvg(file, routeDir, opts) {
  let s = fs.readFileSync(path.join(routeDir, file), 'utf8').replace(/<\?xml[^>]*\?>\s*/, '').replace(/<!--[\s\S]*?-->\s*/g, '').trim();
  let extra = '';
  for (const o of opts) {
    const [k, v] = o.split('=');
    if (k === 'class') extra += ` class="${v}"`;
    if (k === 'width') extra += ` width="${v}"`;
    if (k === 'height') extra += ` height="${v}"`;
  }
  s = s.replace(/<svg/, `<svg aria-hidden="true"${extra}`);
  return s;
}

const screens = loadScreens();
const tpl = fs.readFileSync(path.join(root, 'shared/board.template.html'), 'utf8');
const routes = fs.readdirSync(root).filter((d) => /^route-[a-z]-/.test(d) && d.includes(filter) && fs.existsSync(path.join(root, d, 'route.json')));

for (const dir of routes) {
  const rd = path.join(root, dir);
  const r = JSON.parse(fs.readFileSync(path.join(rd, 'route.json'), 'utf8'));
  let content = fs.readFileSync(path.join(rd, 'content.html'), 'utf8');
  content = content
    .replace(/\{\{r:(\w+)\}\}/g, (a, k) => (r[k] !== undefined ? r[k] : a))
    .replace(/\{\{svg:([^}|]+)((?:\|[^}|]+)*)\}\}/g, (a, f, o) => inlineSvg(f, rd, o.split('|').filter(Boolean)))
    .replace(/\{\{phone:(\w+)\}\}/g, (a, id) => {
      const s = screens[id];
      if (!s) throw new Error(`${dir}: unknown screen ${id}`);
      return `<figure class="phone-box" data-export="${id}"><div class="phone-scale"><div class="phone"><div class="screen ui ${s.cls}" data-screen="${id}">\n${s.html}\n</div></div></div></figure>`;
    });
  const sprite = fs.readFileSync(path.join(rd, 'assets/icons.svg'), 'utf8').replace(/<\?xml[^>]*\?>\s*/, '').replace(/<svg/, '<svg class="sprite" aria-hidden="true"');
  const html = tpl
    .replace(/\{\{r:(\w+)\}\}/g, (a, k) => (r[k] !== undefined ? r[k] : a))
    .replace('{{sprite}}', () => sprite)
    .replace('{{content}}', () => content);
  fs.writeFileSync(path.join(rd, 'index.html'), html);
  console.log('built', path.join(dir, 'index.html'), `(${html.length} bytes)`);
}
