// Ghép ảnh của `sweep.js` thành tờ tổng hợp để rà bằng mắt nhiều template một lúc.
// Dùng:  node tools/board-probe/sheets.js <hậu tố ảnh: a|b|min|max|2d|2dmax|full> [số cột=3] [số hàng=3] [mã template …]
//        node tools/board-probe/sheets.js --files <tệp ra.png> <số cột> <ảnh 1> <ảnh 2> …   (ghép các ảnh tùy chọn, ví dụ mọi trạng thái của một template)
// Đọc PROBE_OUT (mặc định ./board-probe-out); ghi sheet-<hậu tố>-<nn>.png vào cùng thư mục.
const {chromium} = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.resolve(process.env.PROBE_OUT || 'board-probe-out');
const [kind = 'a', colsArg = '3', rowsArg = '3', ...only] = process.argv.slice(2);
const cols = Number(colsArg);
const per = cols * Number(rowsArg);

async function compose(page, files, colsN, outFile) {
  const dir = path.dirname(outFile);
  const html = path.join(dir, '_sheet.html');
  const cells = files.map((f) => `<figure><img src="file://${encodeURI(path.resolve(f))}"><figcaption>${path.basename(f)}</figcaption></figure>`).join('');
  fs.writeFileSync(html, `<meta charset="utf-8"><style>body{margin:0;background:#fff;font:600 14px sans-serif}main{display:grid;grid-template-columns:repeat(${colsN},1fr);gap:6px;padding:6px}figure{margin:0;border:1px solid #bbb}img{width:100%;display:block;background:#f6f6f6}figcaption{padding:2px 6px;background:#111;color:#fff}</style><main>${cells}</main>`);
  await page.goto(`file://${html}`);
  await page.waitForLoadState('load');
  await page.waitForTimeout(300);
  await page.screenshot({path: outFile, fullPage: true});
  fs.rmSync(html, {force: true});
}

(async () => {
  if (kind === '--files') {
    const [outFile, c, ...files] = process.argv.slice(3);
    const browser = await chromium.launch();
    const page = await browser.newPage({viewport: {width: 1560, height: 1000}});
    await compose(page, files, Number(c) || 2, path.resolve(outFile));
    console.log(outFile);
    await browser.close();
    return;
  }
  const rows = JSON.parse(fs.readFileSync(path.join(OUT, 'sweep.json'), 'utf8'));
  const ids = rows.map((r) => r.id).filter((id) => (!only.length || only.includes(id)) && fs.existsSync(path.join(OUT, `${id}.${kind}.png`)));
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1560, height: 1000}});
  let n = 0;
  for (let i = 0; i < ids.length; i += per) {
    const cells = ids
      .slice(i, i + per)
      .map((id) => `<figure><img src="${encodeURIComponent(`${id}.${kind}.png`)}"><figcaption>${id}</figcaption></figure>`)
      .join('');
    // ghi ra tệp rồi mở bằng file:// (trang about:blank không được nạp ảnh file://)
    const html = path.join(OUT, '_sheet.html');
    fs.writeFileSync(
      html,
      `<meta charset="utf-8"><style>body{margin:0;background:#fff;font:600 15px sans-serif}main{display:grid;grid-template-columns:repeat(${cols},1fr);gap:6px;padding:6px}figure{margin:0;border:1px solid #bbb}img{width:100%;height:${Math.round((1560 / cols) * 0.62)}px;object-fit:contain;display:block;background:#f6f6f6}figcaption{padding:2px 6px;background:#111;color:#fff}</style><main>${cells}</main>`,
    );
    await page.goto(`file://${html}`);
    await page.waitForLoadState('load');
    await page.waitForTimeout(300);
    const file = path.join(OUT, `sheet-${kind}-${String(++n).padStart(2, '0')}.png`);
    await page.screenshot({path: file, fullPage: true});
    console.log(file, ids.slice(i, i + per).join(' '));
  }
  fs.rmSync(path.join(OUT, '_sheet.html'), {force: true});
  await browser.close();
})();
