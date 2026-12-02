const { chromium } = require('/Users/sharadsrivastava/personal/khelveer/frontend/node_modules/playwright-core');
const fs = require('fs');
const B = '/Users/sharadsrivastava/personal/khelveer/frontend/brand/';
const A = '/Users/sharadsrivastava/personal/khelveer/frontend/apps/mobile/assets/';
const mark = fs.readFileSync(B + 'whistle-up-mark.svg', 'utf8'); const glyph = fs.readFileSync(B + 'whistle-up-glyph.svg', 'utf8');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const shot = async (html, w, h, out, transparent = false) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(`<body style="margin:0;background:${transparent ? 'transparent' : '#fff'}">${html}</body>`); await p.screenshot({ path: out, omitBackground: transparent }); await p.close(); };
  const svg = (s, size) => s.replace(/width="512" height="512"/, `width="${size}" height="${size}"`);
  await shot(svg(mark.replace('rx="16"', 'rx="0"'), 1024), 1024, 1024, A + 'icon.png');            // iOS: square, OS rounds it
  await shot(`<div style="width:1024px;height:1024px;display:flex;align-items:center;justify-content:center">${svg(glyph, 640)}</div>`, 1024, 1024, A + 'adaptive-icon.png', true); // foreground, safe zone
  await shot(`<div style="width:1242px;height:2436px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(160deg,#1747D1,#0B1F3A);font-family:Helvetica,Arial;color:#fff">${svg(mark, 360)}<div style="font-size:92px;font-weight:800;margin-top:48px;letter-spacing:-1px">Whistle-Up</div><div style="font-size:40px;opacity:.8;margin-top:12px">Train. Improve. Rise.</div></div>`, 1242, 2436, A + 'splash.png');
  await shot(svg(mark, 48), 48, 48, A + 'favicon.png', true);
  await shot(svg(mark, 512), 512, 512, B + 'whistle-up-mark.png', true);
  await b.close();
})();
