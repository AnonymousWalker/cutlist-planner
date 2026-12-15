import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';
import { replay } from './replay.mjs';
import { comparePlans } from './priorities.mjs';

// Fixtures use exact eighths of an inch. This is a test scale, not an input limit.
const sheet = (width, height, quantity = 1, kerf = 1, name = 'stock') =>
  ({ name, width, height, quantity, kerf });
const panel = (width, height, quantity = 1, can_rotate = false, name = 'panel') =>
  ({ name, width, height, quantity, can_rotate });
const fixtures = [
  ['48" strip, kerf on', [sheet(384, 8)], [panel(192, 8, 2)], [1]],
  ['48" strip, kerf off', [sheet(384, 8, 1, 0)], [panel(192, 8, 2)], [0]],
  ['exact kerf allowance', [sheet(385, 8)], [panel(192, 8, 2)], [0]],
  ['grain locked', [sheet(192, 384)], [panel(384, 192)], [1]],
  ['rotation allowed', [sheet(192, 384)], [panel(384, 192, 1, true)], [0]],
  ['limited stock', [sheet(768, 384, 2)], [panel(250, 122, 20, true)], [2]],
  ['cabinet', [sheet(768, 384, 2)], [
    panel(576, 96, 2, false, 'side'), panel(238, 96, 5, true, 'shelf'),
    panel(240, 96, 2, false, 'cap')], [0, 0, 0]],
  ['80 panels', [sheet(768, 384, 10)], [
    panel(190, 95, 60, true, 'shelf'), panel(287, 95, 20, false, 'side')], [0, 0]],
  ['identical stock', [sheet(384, 192, 3)], [
    panel(72, 128, 3, true, 'A'), panel(192, 56, 1, true, 'B'),
    panel(168, 32, 3, true, 'C')], [0, 0, 0]],
  ['priority trade-off', [sheet(400, 104), sheet(192, 128, 2, 1, 'short')],
    [panel(192, 96, 2)], [0]],
];

const base = './node_modules/@0xdoublesharp/bin-packing-wasm/dist/two-d/web/';
const files = new Map([
  ['/', ['text/html', '<!doctype html><title>Offline test</title><link rel="icon" href="data:,">']],
  ['/worker.mjs', ['text/javascript', await readFile('worker.mjs')]],
  ['/priorities.mjs', ['text/javascript', await readFile('priorities.mjs')]],
  ['/bin_packing_wasm.js', ['text/javascript', await readFile(base + 'bin_packing_wasm.js')]],
  ['/bin_packing_wasm_bg.wasm', ['application/wasm', await readFile(base + 'bin_packing_wasm_bg.wasm')]],
]);
const server = createServer((req, res) => {
  const [type, body] = files.get(req.url) || [];
  if (!type) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:' + server.address().port);
  const version = await page.evaluate(async () => {
    const worker = new Worker('/worker.mjs', { type: 'module' });
    const receive = () => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Worker timed out')), 30000);
      worker.onerror = e => reject(Error(e.message));
      worker.onmessage = ({data}) => {
        clearTimeout(timer);
        if (data.error) reject(Error(data.error));
        else resolve(data);
      };
    });
    window.solve = job => {
      const result = receive();
      worker.postMessage(job);
      return result;
    };
    return (await receive()).version;
  });
  assert.equal(version, '0.8.0');
  await context.setOffline(true);
  assert.ok(await page.evaluate(async () => !navigator.onLine &&
    await fetch('/', {cache:'no-store'}).then(() => false, () => true)));
  const requests = [];
  context.on('request', req => requests.push(req.url()));
  console.log('Chrome', browser.version(), 'WASM', version, 'offline after initialization');
  let count = 0, truncated = 0;
  for (const [name, sheets, demands, expected] of fixtures) {
    const job = { sheets, demands };
    const result = await page.evaluate(job => window.solve(job), job);
    const { candidates, leastWaste, fewestCuts } = result;
    for (const p of candidates) {
      try { replay(job, p); } catch (error) {
        console.error(name, 'candidate', candidates.indexOf(p)); throw error;
      }
      count++;
      if (p.raw.search_truncated) truncated++;
    }
    assert.equal(result.unresolved, undefined, name);
    const choices = [candidates[leastWaste], candidates[fewestCuts]];
    for (const p of choices) assert.deepEqual(p.raw.unplaced_quantities, expected, name);
    const stats = choices.map(p => [p.sheets, p.cuts, p.waste / 64]);
    console.log(name, 'unplaced', expected, 'sheets/cuts/waste (in²)', stats);
    if (name === 'identical stock') {
      assert.deepEqual(stats.map(([sheets, cuts]) => [sheets, cuts]), [[1,14],[2,13]]);
    }
    if (name === 'priority trade-off') {
      assert.deepEqual(stats, [[1,4,74],[2,2,192]]);
      // A damaged tree must fail even if the solver's own summary looks fine.
      const bad = structuredClone(choices[0]);
      bad.raw.trees[0].nodes[0].action.offset++;
      assert.throws(() => replay(job, bad), assert.AssertionError);
    }
  }
  assert.deepEqual(requests, []);
  const a = {missing:0, cuts:3, waste:20};
  const worse = [{...a, cuts:4}, {...a, waste:21}, {missing:1, cuts:0, waste:0}];
  assert.deepEqual(comparePlans([...worse, a]), {leastWaste:3, fewestCuts:3});
  assert.deepEqual(comparePlans([{ missing: 1, unplaced: [0,1] },
    { missing: 1, unplaced: [1,0] }]), {unresolved:true});
  console.log(fixtures.length, 'jobs,', count, 'candidate replays passed, no network requests during solves');
  console.log(truncated, 'candidate searches flagged as truncated');
} finally {
  server.close();
  await browser?.close();
}
