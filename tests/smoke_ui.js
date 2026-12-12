// Playwright Chromium 390px smoke test. usage: node smoke_ui.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 } });
  const page = await ctx.newPage();
  const errs = [], ext = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  page.on('request', r => { if (!r.url().startsWith('file://') && !r.url().startsWith('data:')) ext.push(r.url()); });
  let pass = 0, fail = 0;
  const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
  await page.goto(url);
  const txt = id => page.textContent('#' + id);
  const set = (id, v) => page.fill('#' + id, String(v));
  ok((await txt('total')) === '0円', 'initial zero');
  // T01
  await set('lifeNew', 90000); await set('careNew', 85000); await set('pensionNew', 100000); await set('eq', 50000);
  ok((await txt('total')) === '26,857円', 'T01 total');
  ok((await txt('itLifeTotal')) === '120,000円' && (await txt('rtLifeTotal')) === '70,000円', 'T01 totals');
  // T02 under23
  for (const f of ['lifeNew', 'careNew', 'pensionNew', 'eq']) await set(f, 0);
  await set('gross', 6000000); await set('otherIT', 1900000); await set('otherRT', 1680000);
  await set('lifeNew', 120000); await set('eq', 30000);
  await page.check('#under23');
  ok((await txt('itLifeTotal')) === '60,000円' && (await txt('rtLifeTotal')) === '28,000円', 'T02 deductions');
  ok((await txt('total')) === '8,895円', 'T02 total');
  ok(await page.isVisible('#badge23'), 'badge23 visible');
  await page.uncheck('#under23');
  ok(!(await page.isVisible('#badge23')), 'badge23 hidden');
  // T03 old advantage
  await set('lifeNew', 30000); await set('lifeOld', 80000); await set('eq', 0); await set('gross', 4000000); await set('otherIT', 600000); await set('otherRT', 600000);
  ok(await page.isVisible('#warnOld'), 'old advantage warning');
  ok((await txt('total')) === '5,798円', 'T03 total');
  // empty/NaN
  await set('gross', ''); ok(!/NaN/.test(await page.textContent('body')), 'no NaN on empty');
  // persistence
  await set('gross', 4000000);
  await page.reload();
  ok((await page.inputValue('#gross')) === '4000000', 'localStorage restore');
  const lsKey = await page.evaluate(() => Object.keys(localStorage));
  ok(lsKey.length === 1 && lsKey[0] === 'earthquake_life_insurance_deduction_checker_v1', 'localStorage key');
  // preset
  await page.click('#preset'); ok((await page.inputValue('#otherIT')) === '600000', 'preset 15%');
  // reset
  await page.click('#reset'); ok((await page.inputValue('#gross')) === '5000000' && (await txt('total')) === '0円', 'reset');
  // layout / content
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll');
  ok((await page.textContent('body')).includes('参考目安'), 'reference label');
  ok((await page.$$eval('a', as => as.filter(a => /a8\.net/i.test(a.href)).length)) === 0, 'no A8 link');
  ok(errs.length === 0, 'console errors: ' + errs.join('|'));
  ok(ext.length === 0, 'external requests: ' + ext.join('|'));
  await b.close();
  console.log(`PASS=${pass} FAIL=${fail}`);
  process.exit(fail ? 1 : 0);
})();
