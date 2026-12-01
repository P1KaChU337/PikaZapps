/* Рендер картинки-превью для соцсетей: assets/img/og.jpg (1200×630).
   Нужен Playwright с Chromium:  npm i -D playwright && npx playwright install chromium
   Запуск из корня репозитория:  node tools/og/render.js */
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('file://' + path.join(__dirname, 'og.html'), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, '..', '..', 'assets', 'img', 'og.jpg');
  await (await page.$('#og')).screenshot({ path: out, type: 'jpeg', quality: 86 });
  console.log('saved', out);
  await browser.close();
})();
