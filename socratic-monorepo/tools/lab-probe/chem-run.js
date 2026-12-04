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
      // bảng điều khiển đã mở từ bài trước (trạng thái nhớ trong trang) thì không còn nút mở
      const open = p.getByRole('button', {name: /Mở bảng điều khiển/});
      if (!(await p.locator('[data-testid="chem3d-sample"]').first().isVisible()) && (await open.count())) await open.first().click();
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
      // PROBE_POUR=1: kéo chuột thật một chai chất lỏng và một chai chất rắn tới miệng ống (chỉ số PROBE_TUBE, mặc định 1), giữ yên rồi chụp
      // -pour.png (tư thế rót, dòng chảy) và -scoop.png (thìa / kẹp, hạt rơi); chai lấy theo PROBE_LIQ / PROBE_SOL (id chất) hoặc chai đầu tiên trên kệ
      if (process.env.PROBE_POUR) {
        const scr = (xyz) =>
          p.evaluate(([x, y, z]) => {
            const {camera, renderer} = window.__stage;
            const v = new camera.position.constructor(x, y, z).project(camera);
            const r = renderer.domElement.getBoundingClientRect();
            return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
          }, xyz);
        for (const [kind, want, tag] of [['liquid', process.env.PROBE_LIQ, 'pour'], ['solid', process.env.PROBE_SOL, 'scoop']]) {
          const pts = await p.evaluate(() => window.__chemPts());
          const bt = pts.bottles.find((x) => (want ? x.id === want : x.kind === kind));
          if (!bt) {
            console.log(id, `no ${kind} bottle on shelf`);
            continue;
          }
          const [bx, by] = await scr(bt.p);
          const [mx, my] = await scr(pts.mouths[+(process.env.PROBE_TUBE || 1)]);
          await p.mouse.move(bx, by);
          await p.mouse.down();
          for (let s = 1; s <= 12; s++) {
            await p.mouse.move(bx + ((mx - bx) * s) / 12, by + ((my - by) * s) / 12);
            await p.waitForTimeout(120);
          }
          await p.waitForTimeout(+(process.env.PROBE_POURMS || 4000));
          await p.screenshot({path: `${OUT}/chem-${id}-${tag}.png`});
          await p.mouse.up();
          await p.waitForTimeout(1500);
        }
      }
      const st = await p.evaluate(() => window.__chem.lab.vessels.map((v) => ({id: v.id, ml: +v.liquidMl.toFixed(1), sp: Object.entries(v.moles).filter(([, m]) => m > 1e-7).map(([k]) => k)})));
      console.log(id, errs.length ? 'ERRORS ' + JSON.stringify([...new Set(errs)].slice(0, 3)) : 'ok', JSON.stringify(st));
    } catch (e) {
      console.log(id, 'CRASH', String(e).slice(0, 300));
    }
  }
  await b.close();
})();
