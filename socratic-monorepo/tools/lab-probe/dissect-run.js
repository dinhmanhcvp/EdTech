// Máy dò /lab (bản dev, cổng PROBE_PORT mặc định 3001): làm lần lượt MỌI bước của bài mổ qua móc dev `window.__dissect`
// (cầm đúng dụng cụ, ghim / cắt / lật / nhỏ thuốc) và chụp ảnh sau từng bước để soi mẫu giữa chừng bằng mắt.
// Dùng: node tools/lab-probe/dissect-run.js dissect-frog dissect-heart …  → ảnh dissect-<mã>-<bước>.png
const {chromium} = require('playwright');
const PORT = process.env.PROBE_PORT || 3001;
const OUT = process.env.PROBE_OUT || '.';
const ids = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1280, height: 800}});
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGE ' + String(e).slice(0, 200)));
  p.on('console', (m) => m.type() === 'error' && !/api|500|Failed to load resource|404/.test(m.text()) && errs.push(m.text().slice(0, 200)));
  for (const id of ids) {
    errs.length = 0;
    try {
      await p.goto(`http://localhost:${PORT}/lab?bai=${id}`, {timeout: 240000});
      await p.waitForFunction(() => window.__dissect && window.__stage, null, {timeout: 120000});
      await p.waitForTimeout(+(process.env.PROBE_WAIT || 9000));
      await p.screenshot({path: `${OUT}/dissect-${id}-0.png`});
      const n = await p.evaluate(() => window.__dissect.spec.steps.length);
      for (let i = 0; i < n; i++) {
        const kind = await p.evaluate((i) => {
          const L = window.__dissect;
          const s = L.spec.steps[i];
          const tool = s.kind === 'pin' ? 'pin' : s.kind === 'cut' ? s.tool : s.kind === 'open' ? 'forceps' : s.kind === 'drop' ? 'dropper' : null;
          L.dispatch({t: 'tool', tool});
          if (s.kind === 'pin') s.targets.forEach((_, k) => L.dispatch({t: 'pin', i: k}));
          else if (s.kind === 'cut') L.dispatch({t: 'cut', s: 1});
          else if (s.kind === 'open') s.flaps.forEach((f) => L.dispatch({t: 'open', flap: f, v: 1}));
          else if (s.kind === 'drop') L.dispatch({t: 'drop'});
          else s.organs.forEach((o) => L.dispatch({t: 'name', organ: o}));
          return s.kind;
        }, i);
        await p.waitForTimeout(kind === 'open' ? 5000 : 2500);
        await p.screenshot({path: `${OUT}/dissect-${id}-${i + 1}-${kind}.png`});
      }
      const st = await p.evaluate(() => { const s = window.__dissect.st; return {warn: s.warn, named: s.named.length, drops: s.drops, open: s.open}; });
      console.log(id, errs.length ? 'ERRORS ' + JSON.stringify([...new Set(errs)].slice(0, 3)) : 'ok', JSON.stringify(st));
    } catch (e) {
      console.log(id, 'CRASH', String(e).slice(0, 300));
    }
  }
  await b.close();
})();
