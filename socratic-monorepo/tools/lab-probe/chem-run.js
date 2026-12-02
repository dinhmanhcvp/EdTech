// Máy dò /lab (bản dev, cổng PROBE_PORT mặc định 3001): chạy THAO TÁC MẪU của bài Hóa (nút "Xem thao tác mẫu" trong bảng điều khiển)
// rồi chụp ảnh giữa thí nghiệm để soi hiện tượng trong ống (màu dung dịch, kết tủa, bọt, khí, mẩu rắn) bằng mắt.
// Dùng: node tools/lab-probe/chem-run.js CHEM_LAB_HALIDE_ID CHEM_LAB_CATION_NAOH …  → ảnh chem-<mã>-a.png (ngay sau khi cho chất), -b.png (sau PROBE_HOLD ms)
// Thêm PROBE_ZOOM=1 để phóng máy quay vào giá ống trước khi chụp.
const {chromium} = require('playwright');
const PORT = process.env.PROBE_PORT || 3001;
const OUT = process.env.PROBE_OUT || '.';
const HOLD = +(process.env.PROBE_HOLD || 12000);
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
      await p.waitForFunction(() => window.__chem && window.__stage, null, {timeout: 120000});
      await p.waitForTimeout(+(process.env.PROBE_WAIT || 8000));
      await p.getByRole('button', {name: /Mở bảng điều khiển/}).click();
      await p.waitForSelector('[data-testid="chem3d-sample"]', {timeout: 20000});
      await p.click('[data-testid="chem3d-sample"]');
      if (process.env.PROBE_ZOOM)
        await p.evaluate(() => {
          const {camera, controls} = window.__stage;
          controls.minDistance = 1;
          controls.target.set(-1.0, 0.6, 1.05);
          camera.position.set(-1.0, 1.5, 4.6);
        });
      await p.waitForTimeout(2500);
      await p.screenshot({path: `${OUT}/chem-${id}-a.png`});
      await p.waitForTimeout(HOLD);
      await p.screenshot({path: `${OUT}/chem-${id}-b.png`});
      const st = await p.evaluate(() => window.__chem.lab.vessels.map((v) => ({id: v.id, ml: +v.liquidMl.toFixed(1), sp: Object.entries(v.moles).filter(([, m]) => m > 1e-7).map(([k]) => k)})));
      console.log(id, errs.length ? 'ERRORS ' + JSON.stringify([...new Set(errs)].slice(0, 3)) : 'ok', JSON.stringify(st));
    } catch (e) {
      console.log(id, 'CRASH', String(e).slice(0, 300));
    }
  }
  await b.close();
})();
