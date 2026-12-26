#!/usr/bin/env node
'use strict';
/**
 * Deletes every test tree in artifacts/tree-ledger.jsonl that has no "deleted" entry, using the
 * admin token recorded when it was made. Run after an interrupted test run:
 *   BASE_URL=https://veedu-family.vercel.app node e2e/cleanup.js
 * With --check it only lists what is still there.
 */
const fs = require('node:fs');
const path = require('node:path');

const LEDGER = path.join(__dirname, 'artifacts', 'tree-ledger.jsonl');
const check = process.argv.includes('--check');
const base = process.env.BASE_URL ? process.env.BASE_URL.replace(/\/$/, '') : null;

(async () => {
  if (!fs.existsSync(LEDGER)) return console.log('No ledger: nothing to clean up.');
  const open = new Map();
  for (const line of fs.readFileSync(LEDGER, 'utf8').split('\n').filter(Boolean)) {
    const e = JSON.parse(line);
    if (base && e.base !== base) continue;
    const id = `${e.base} ${e.key}`;
    if (e.event === 'created') open.set(id, e);
    if (e.event === 'deleted') open.delete(id);
  }
  let left = 0;
  for (const e of open.values()) {
    if (check) {
      const r = await fetch(`${e.base}/api/trees/${e.key}`);
      console.log(`${r.status === 404 ? 'gone   ' : 'PRESENT'} ${e.base}/t/${e.key} (${e.who})`);
      if (r.status !== 404) left++;
      continue;
    }
    const r = await fetch(`${e.base}/api/trees/${e.key}`, { method: 'DELETE', headers: { authorization: `Bearer ${e.adminToken}` } });
    const ok = r.status === 200 || r.status === 404;
    fs.appendFileSync(LEDGER, `${JSON.stringify({ at: new Date().toISOString(), base: e.base, event: ok ? 'deleted' : 'delete-failed', key: e.key, status: r.status, by: 'cleanup.js' })}\n`);
    console.log(`${ok ? 'deleted' : 'FAILED '} ${e.base}/t/${e.key} (${r.status})`);
    if (!ok) left++;
  }
  console.log(check ? `${left} tree(s) still present.` : `${open.size} checked, ${left} left.`);
  process.exit(left ? 1 : 0);
})();
