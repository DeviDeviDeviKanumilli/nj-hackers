// node tools/mascot/render.cjs <outdir> [views] [turns]   (needs the dev server on :5173)
// Renders each view at each turn, e.g. plug-0.png, plug-10.png ... for the scroll animation.
const { chromium } = require('/Users/devk/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const fs = require('fs'), path = require('path');
const out = process.argv[2] || path.join(__dirname, 'out');
const views = (process.argv[3] || 'plug,ask').split(',').filter(Boolean);
const turns = (process.argv[4] || '0,10,20,30,40').split(',').filter(Boolean);
const W = 1100, H = 1320;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  for (const v of views) for (const t of turns) {
    await p.goto(`http://localhost:5173/tools/mascot/mascot.html?view=${v}&turn=${t}&w=${W}&h=${H}`);
    await p.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
    const data = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    fs.writeFileSync(path.join(out, `${v}-${t}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log('rendered', v, t);
  }
  await b.close();
})();
