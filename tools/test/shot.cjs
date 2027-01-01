// Kullanım: node shot.cjs çıktı.png "url" [genişlik] [yükseklik] [beklenecek js ifadesi]
const { chromium } = require('playwright');
(async () => {
  const jobs = JSON.parse(process.argv[2]); // [{out,url,w,h,wait,eval}]
  const b = await chromium.launch();
  await Promise.all(jobs.map(async (j) => {
    const p = await b.newPage({ viewport: { width: j.w || 960, height: j.h || 540 } });
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 600)); });
    p.on('pageerror', (e) => console.log('[hata]', String(e.stack || e).slice(0, 900)));
    await p.goto(j.url);
    await p.waitForFunction(j.wait || 'window.__ready', null, { timeout: j.timeout || 60000 }).catch((e) => console.log('bekleme:', e.message.split('\n')[0]));
    if (j.eval) console.log(await p.evaluate(j.eval));
    const i = await p.evaluate('window.__info'); if (i) console.log(j.out.split('/').pop(), i);
    await p.screenshot({ path: j.out });
  }));
  await b.close();
})();
