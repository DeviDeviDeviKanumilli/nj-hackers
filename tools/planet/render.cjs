// node tools/planet/render.cjs <outdir> [views] [props] [planet|island]   (needs the dev server on :5173)
//   planet: views are degrees (0 Hackathons, 240 the 404); props sit on hexagon isles
//   island: the floating New Jersey; view plug is Get involved's
// Renders each picture twice: the colour picture and a lighting-only mask (?mask=1).
const { chromium } = require('/Users/devk/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
const fs = require('fs'), path = require('path');
const out = process.argv[2] || path.join(__dirname, 'out');
const views = (process.argv[3] || '0,120,240').split(',').filter(Boolean);
const props = (process.argv[4] || '').split(',').filter(Boolean);
const world = process.argv[5] || 'planet';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1320, height: 1320 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  const shot = async (query, size, file) => {
    await p.setViewportSize({ width: size, height: size });
    await p.goto(`http://localhost:5173/tools/planet/${world}.html?${query}&size=${size}`);
    await p.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
    const data = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    fs.writeFileSync(path.join(out, file), Buffer.from(data.split(',')[1], 'base64'));
    console.log('rendered', file);
  };
  // Planets: a wider view on a bigger canvas, so the outer clouds and islets are never cut off.
  const wide = world === 'island' ? '' : '&fov=32';
  for (const v of views) for (const mask of [0, 1]) await shot(`view=${v}${wide}${mask ? '&mask=1' : ''}`, 1320, `${world}-${v}${mask ? '-mask' : ''}.png`);
  for (const n of props) for (const mask of [0, 1]) await shot(`prop=${n}${mask ? '&mask=1' : ''}`, 600, `isle-${n}${mask ? '-mask' : ''}.png`);
  await b.close();
})();
