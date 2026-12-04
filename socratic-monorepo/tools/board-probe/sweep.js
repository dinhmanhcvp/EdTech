// Máy dò quét MỌI mô phỏng của bảng (không phải /lab): mở từng template ở trang đứng riêng `/xem`, chụp hình ở hai thời điểm của hoạt ảnh,
// ở thanh trượt nhỏ nhất và lớn nhất (và bản 2D dự phòng nếu template có nút 3D/2D), ghi lỗi trang/console và dò số hỏng (NaN, Infinity, undefined)
// trong thuộc tính SVG lẫn chữ hiển thị.
//
// Cần: máy chủ dev của teacher-board (mặc định cổng 3103: `cd apps/teacher-board && npx next dev -p 3103`) và Playwright.
// Ảnh: <mã>.a/.b (hai thời điểm; chuỗi bước thì b = giữa chuỗi, .last = bước cuối), .min/.max (thanh trượt), .m-<lựa chọn> (từng chế độ),
//      .2d/.2dmax/.2d-<lựa chọn> (bản 2D dự phòng), .full (cả khung mô phỏng kèm bảng điều khiển).
// Dùng:  node tools/board-probe/sweep.js [mã template …]        (bỏ trống = mọi preset không thuộc /lab + mọi template lõi cũ)
// Biến môi trường: PROBE_PORT (3103), PROBE_OUT (thư mục ảnh + sweep.json, mặc định ./board-probe-out), PROBE_FAST=1 (chỉ chụp trạng thái mặc định),
// PROBE_MATCH (biểu thức chính quy lọc mã, ví dụ '^PHYS').
// Preset lấy từ services/ai-engine/data/preset_catalog.json (test presetRegistry giữ tệp này khớp PRESETS); template lõi cũ mở bằng `/xem?q=<câu>`
// theo đúng danh sách trình diễn ở apps/teacher-board/src/__tests__/liveDemoCases.test.ts (đổi ở đó thì đổi ở đây).
// Lưu ý: Chromium phần mềm trên máy ảo vẽ WebGL vài khung/giây: ảnh dùng được, đừng tin độ mượt.
const {chromium} = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const PORT = process.env.PROBE_PORT || '3103';
const OUT = path.resolve(process.env.PROBE_OUT || 'board-probe-out');
const FAST = process.env.PROBE_FAST === '1';

/** template lõi cũ: [mã, câu gõ trên bảng] */
const LEGACY = [
  ['MATH_GRAPH', 'y = x^2 ; y = 2x + 3'],
  ['MATH_TRIG_WAVE', 'y = 2sin(3x)'],
  ['MATH_FUNC_2D', 'nguyên hàm của x^3'],
  ['GEO_SOLID', 'hình chóp S.ABCD'],
  ['MATH_3D_OXYZ', 'x^2 + y^2 + z^2 = 9'],
  ['MATH_INTEGRAL_3D_REVOLVE', 'y = sqrt(x); a = 0; b = 4 tròn xoay'],
  ['MATH_DYNAMIC_GEOMETRY', 'đường Euler tam giác'],
  ['MATH_LINEAR_PROGRAMMING', 'x + y <= 6; x >= 0; y >= 0; max 3x+2y'],
  ['MATH_COBWEB_CHAOS', 'x_{n+1} = 3.9 x_n (1 - x_n)'],
  ['MATH_STAT_BOXPLOT', 'Min=1, Q1=5, Q2=8, Q3=12, Max=20'],
  ['MATH_VARIATION_TABLE', "x | -∞ -1 1 +∞\ny' | + 0 - 0 +\ny | -∞ ↗ 3 ↘ -1 ↗ +∞"],
  ['PHYS_PROJECTILE', 'ném xiên v0 = 22 m/s'],
  ['PHYS_PENDULUM', 'con lắc đơn'],
  ['PHYS_INCLINED', 'mặt phẳng nghiêng có ma sát'],
  ['PHYS_RIPPLE_TANK', 'giao thoa sóng hai nguồn'],
  ['PHYS_RLC_PHASOR', 'mạch RLC cộng hưởng'],
  ['PHYS_GAS_STATE_PV', 'chu trình Carnot'],
  ['PHYS_DOUBLE_PENDULUM', 'con lắc kép'],
  ['PHYS_CORIOLIS_FORCE', 'lực Coriolis'],
  ['PHYS_FRAUNHOFER_DIFF', 'nhiễu xạ 5 khe'],
  ['PHYS_OPTICS_LENS', 'thấu kính hội tụ f = 100'],
  ['CHEM_BALANCE_SCALE', 'Fe + O2 -> Fe2O3'],
  ['CHEM_MOLECULE_3D', 'SF6'],
  ['CHEM_LE_CHATELIER_GAS', '2NO2 ⇌ N2O4'],
  ['CHEM_GALVANIC_DANIELL', 'Pin Daniell'],
  ['CHEM_SN2_MECHANISM', 'SN2'],
  ['CHEM_CFT_COMPLEX_3D', 'CFT d6'],
  ['CHEM_CRYSTAL_LATTICE', 'FCC'],
  ['CHEM_ORGANIC_SKELETAL', 'cyclohexane ghế'],
  ['CHEM_REACTION_LAB', 'Mg + HCl 40°C'],
  ['BIO_PHOTOSYNTHESIS', 'quang hợp'],
  ['BIO_DNA_HELIX', 'ADN'],
  ['BIO_HEART_CYCLE', 'nhịp tim 120 BPM'],
  ['BIO_PUNNETT_SQUARE', 'P: AaBb × AaBb'],
  ['BIO_HARDY_WEINBERG', '0,04AA + 0,32Aa + 0,64aa = 1'],
  ['BIO_STOMATA_GAS', 'khí khổng'],
  ['BIO_OSMOSIS_CELL', 'thẩm thấu'],
  ['BIO_OPERON_LAC', 'Operon Lac'],
  ['BIO_CELL_RESPIRATION', 'chuỗi truyền electron ATP synthase'],
  ['BIO_LOTKA_VOLTERRA', 'Lotka-Volterra'],
  ['BIO_CELL_SIGNALING', 'GPCR apoptosis'],
];
const LAB_FAMILY = new Set(['CHEM_BENCH', 'PHYS_BENCH']);
const LAB_EXTRA = new Set(['CHEM_HALOGEN_LAB', 'CHEM_VIRTUAL_TESTTUBE']);

function allTargets() {
  const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'services/ai-engine/data/preset_catalog.json'), 'utf8'));
  const presets = cat.filter((c) => !LAB_FAMILY.has(c.family) && !LAB_EXTRA.has(c.id)).map((c) => ({id: c.id, family: c.family, url: `/xem?id=${c.id}`}));
  const legacy = LEGACY.map(([id, q]) => ({id, family: 'LEGACY', url: `/xem?q=${encodeURIComponent(q)}`}));
  return [...presets, ...legacy];
}

/** đặt mọi thanh trượt (trừ thanh thời gian) về min / max / giá trị ban đầu; trả số thanh đã đặt */
const setSliders = (page, where) =>
  page.evaluate((mode) => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    let n = 0;
    for (const el of document.querySelectorAll('[data-template-id] input[type=range]')) {
      if (el.closest('[data-testid=scene-time]') || el.getAttribute('data-testid') === 'scene-time' || el.disabled || el.offsetParent === null) continue;
      if (el.dataset.probe0 === undefined) el.dataset.probe0 = el.value;
      const v = mode === 'min' ? el.min : mode === 'max' ? el.max : el.dataset.probe0;
      setter.call(el, v);
      el.dispatchEvent(new Event('input', {bubbles: true}));
      el.dispatchEvent(new Event('change', {bubbles: true}));
      n++;
    }
    return n;
  }, where);

/** số hỏng trong hình và chữ: thuộc tính SVG chứa NaN/Infinity, chữ hiển thị chứa NaN/undefined/Infinity/[object */
const scanBad = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-template-id]');
    if (!root) return {attr: 0, text: [], blank: true};
    let attr = 0;
    const sample = [];
    for (const el of root.querySelectorAll('svg *')) {
      for (const a of el.attributes) {
        if (/NaN|Infinity|undefined/.test(a.value) && !/^(class|data-|aria-|id)/.test(a.name)) {
          attr++;
          if (sample.length < 3) sample.push(`${el.tagName}.${a.name}=${a.value.slice(0, 60)}`);
        }
      }
    }
    const txt = (root.innerText || '') + ' ' + [...root.querySelectorAll('svg text')].map((t) => t.textContent).join(' ');
    const text = [...new Set(txt.match(/[^\s]{0,14}(?:NaN|undefined|Infinity|\[object)[^\s]{0,10}/g) || [])].slice(0, 5);
    return {attr, sample, text};
  });

/** khung của vùng hình chính: svg/canvas lớn nhất trong widget */
const mainVisual = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('[data-template-id]');
    if (!root) return null;
    let best = null;
    let area = 0;
    for (const el of root.querySelectorAll('svg, canvas')) {
      const r = el.getBoundingClientRect();
      if (r.width * r.height > area && r.width > 150) {
        area = r.width * r.height;
        best = {x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: Math.min(r.height, 900)};
      }
    }
    return best;
  });

async function shot(page, file) {
  const clip = await mainVisual(page);
  if (clip && clip.width > 0 && clip.height > 0) return page.screenshot({path: file, clip, fullPage: true});
  return page.screenshot({path: file});
}

(async () => {
  fs.mkdirSync(OUT, {recursive: true});
  const want = process.argv.slice(2);
  const match = process.env.PROBE_MATCH ? new RegExp(process.env.PROBE_MATCH) : null;
  const targets = allTargets().filter((t) => (!want.length || want.includes(t.id)) && (!match || match.test(t.id)));
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1280, height: 900}});
  const errs = [];
  page.on('pageerror', (e) => errs.push('PAGE ' + String(e).slice(0, 240)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|404|ERR_CONNECTION|api\/v1|favicon|Download the React DevTools/i.test(m.text()) && errs.push(m.text().slice(0, 240)));
  const rows = [];
  for (const t of targets) {
    errs.length = 0;
    const row = {id: t.id, family: t.family};
    const t0 = Date.now();
    try {
      await page.goto(`http://localhost:${PORT}${t.url}`, {timeout: 240000, waitUntil: 'domcontentloaded'});
      await page.waitForSelector('[data-template-id]', {timeout: 180000});
      row.opened = await page.getAttribute('[data-template-id]', 'data-template-id');
      await page.waitForTimeout(2200);
      row.is3d = (await page.locator('[data-template-id] canvas').count()) > 0 && (await page.locator('[data-testid=scene-view-toggle], [data-testid=process-view-toggle], [data-testid=anatomy-view-toggle]').count()) > 0;
      if (row.is3d) await page.waitForTimeout(3500); // mô hình GLB tải xong
      // bấm chạy nếu hoạt ảnh chưa tự chạy
      const play = page.locator('[data-testid=scene-play]');
      if ((await play.count()) && /Chạy/.test((await play.first().innerText()) || '')) await play.first().click();
      await page.waitForTimeout(900);
      const a = await shot(page, path.join(OUT, `${t.id}.a.png`));
      // chuỗi bước: sang giữa chuỗi; phép thử ngẫu nhiên: chạy loạt lớn nhất — để ảnh thứ hai có nội dung
      const next = page.locator('[data-testid=process-next]');
      if (await next.count()) {
        const steps = await page.locator('[data-testid^=process-step-]').count();
        for (let i = 0; i < Math.ceil((steps - 1) / 2); i++) await next.click();
      }
      const run = page.locator('[data-testid^=trial-run-]');
      if (await run.count()) await run.last().click();
      await page.waitForTimeout(1300);
      const b = await shot(page, path.join(OUT, `${t.id}.b.png`));
      if (await next.count()) {
        while (await next.isEnabled()) await next.click();
        await page.waitForTimeout(1000);
        await shot(page, path.join(OUT, `${t.id}.last.png`));
      }
      row.moving = Buffer.compare(a, b) !== 0;
      row.bad = await scanBad(page);
      await page.locator('[data-template-id]').first().screenshot({path: path.join(OUT, `${t.id}.full.png`)}).catch(() => undefined);
      if (!FAST) {
        row.sliders = await setSliders(page, 'min');
        if (row.sliders) {
          await page.waitForTimeout(700);
          await shot(page, path.join(OUT, `${t.id}.min.png`));
          row.badMin = await scanBad(page);
          await setSliders(page, 'max');
          await page.waitForTimeout(700);
          await shot(page, path.join(OUT, `${t.id}.max.png`));
          row.badMax = await scanBad(page);
          await setSliders(page, 'reset');
        }
        // từng lựa chọn của ô chọn đầu tiên (chế độ của cảnh: thẳng đều / biến đổi đều / rơi tự do…): chụp ở khung nhìn hiện tại
        const sel = page.locator('[data-template-id] select[data-testid^=scene-param-]').first();
        row.modes = [];
        if (await sel.count()) {
          const opts = await sel.locator('option').evaluateAll((os) => os.map((o) => o.value));
          const cur = await sel.inputValue();
          for (const v of opts.slice(0, 8)) {
            if (v === cur) continue;
            await sel.selectOption(v);
            await page.waitForTimeout(row.is3d ? 1500 : 700);
            await shot(page, path.join(OUT, `${t.id}.m-${v}.png`));
            const bad = await scanBad(page);
            if (bad.attr || bad.text.length) row[`badMode_${v}`] = bad;
            row.modes.push(v);
          }
          await sel.selectOption(cur);
        }
        const two = page.locator('[data-testid=scene-view-toggle] button, [data-testid=process-view-toggle] button, [data-testid=anatomy-view-toggle] button').filter({hasText: /^2D$/});
        if (await two.count()) {
          await two.first().click();
          await page.waitForTimeout(900);
          await shot(page, path.join(OUT, `${t.id}.2d.png`));
          row.bad2d = await scanBad(page);
          if (row.sliders) {
            await setSliders(page, 'max');
            await page.waitForTimeout(500);
            await shot(page, path.join(OUT, `${t.id}.2dmax.png`));
            row.bad2dMax = await scanBad(page);
            await setSliders(page, 'reset');
          }
          if (await sel.count()) {
            const cur = await sel.inputValue();
            for (const v of row.modes) {
              await sel.selectOption(v);
              await page.waitForTimeout(600);
              await shot(page, path.join(OUT, `${t.id}.2d-${v}.png`));
              const bad = await scanBad(page);
              if (bad.attr || bad.text.length) row[`bad2dMode_${v}`] = bad;
            }
            await sel.selectOption(cur);
          }
        }
      }
    } catch (e) {
      row.crash = String(e).slice(0, 240);
    }
    row.sec = +((Date.now() - t0) / 1000).toFixed(1);
    row.errs = [...new Set(errs)].slice(0, 4);
    rows.push(row);
    console.log(JSON.stringify(row));
  }
  fs.writeFileSync(path.join(OUT, 'sweep.json'), JSON.stringify(rows, null, 1));
  const badOf = (r) => Object.keys(r).some((k) => k.startsWith('bad') && r[k] && (r[k].attr || (r[k].text && r[k].text.length)));
  const sum = {
    total: rows.length,
    crashed: rows.filter((r) => r.crash).length,
    wrongTemplate: rows.filter((r) => r.opened && r.opened !== r.id).map((r) => `${r.id}→${r.opened}`),
    withErrors: rows.filter((r) => r.errs.length).map((r) => r.id),
    badNumbers: rows.filter(badOf).map((r) => r.id),
    still: rows.filter((r) => r.moving === false).length,
  };
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(sum, null, 1));
  console.log('TỔNG', JSON.stringify(sum));
  await browser.close();
})();
