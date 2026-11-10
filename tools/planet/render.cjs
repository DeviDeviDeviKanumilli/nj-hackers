// node tools/planet/render.cjs  (needs the dev server on :5173)
const { chromium } = require('/Users/devk/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const fs = require('fs'), path = require('path');
const out = process.argv[2] || path.join(__dirname, 'out');
const views = (process.argv[3] || '0,120,240').split(',');
const props = (process.argv[4] || '').split(',').filter(Boolean);
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 1100 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 200)); });
  for (const v of views.filter(Boolean)) {
    await p.goto(`http://localhost:5173/tools/planet/planet.html?view=${v}&size=1100`);
    await p.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
    const data = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    fs.writeFileSync(path.join(out, `planet-${v}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log('rendered', v);
  }
  for (const name of props) {
    await p.setViewportSize({ width: 600, height: 600 });
    await p.goto(`http://localhost:5173/tools/planet/planet.html?prop=${name}&size=600`);
    await p.waitForFunction(() => window.__done === true, null, { timeout: 120000 });
    const data = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    fs.writeFileSync(path.join(out, `isle-${name}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log('rendered', name);
  }
  await b.close();
})();
