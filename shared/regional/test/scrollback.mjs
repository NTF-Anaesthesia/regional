#!/usr/bin/env node
// Regional anaesthesia app: going back keeps the screen's scroll position (hash-routed pages: the engine pages' hub and
// chapters in shell.js, and spinal/). A phone reader scrolls the hub, opens a chapter, goes back (browser Back, which is
// also the Android back gesture, or the page's own Hub button) and lands where they were; going forward opens at the top.
//
//   node shared/regional/test/scrollback.mjs          phone viewport, upper-limb/shoulder/ and spinal/
//   options: --pages=a/,b/   --json=<file>   --failsOnly
//
// Checks, per page:
//   1. hub scrolled down → tap a chapter in the hub's list: the chapter opens at the top;
//   2. browser Back: the hub is back at the same scrollY;
//   3. browser Forward: the chapter, at its own scrollY (the top);
//   4. chapter scrolled down → the bar's Hub button (a forward link to the shallower hub): the hub's scrollY again;
//   5. the same chapter opened again from the hub (a forward move): the top, not where it was left;
//   6. Back from that chapter, then off to another page and Back again: the hub's scrollY survives the page change.

import { listArg, BASE, launch, openContext, waitReady, reporter } from './lib.mjs';

const PAGES = listArg('pages', ['upper-limb/shoulder/', 'spinal/']);
const R = reporter('Scroll back');
const NEAR = 3; // px

const browser = await launch();
for (const p of PAGES) {
  const { ctx, page, log } = await openContext(browser, { vp: '390' });
  try {
    await page.goto(`${BASE}${p}`, { waitUntil: 'load' });
    await waitReady(page);
    await page.waitForFunction(() => document.body.dataset.tbReady === 'true' || document.body.dataset.spReady === 'true', null, { timeout: 30000 });
    const y = () => page.evaluate(() => Math.round(scrollY));
    const settle = (ms = 700) => page.waitForTimeout(ms);
    const homeBtn = (await page.$('#tb-home-link')) ? '#tb-home-link' : '#sp-home-link';

    // A chapter link in the hub, scrolled to the middle of the screen (so the hub is well down the page).
    const href = await page.evaluate(() => {
      const hub = document.getElementById('ch-home');
      const links = [...hub.querySelectorAll('a[href^="#ch-"]')].filter((a) => a.getAttribute('href') !== '#ch-home' && a.getClientRects().length && !a.closest('[hidden]'));
      const a = links.sort((m, n) => n.getBoundingClientRect().top - m.getBoundingClientRect().top).find((l) => l.getBoundingClientRect().top + scrollY > innerHeight * 0.8) || links.at(-1);
      a.dataset.sbTest = '1';
      scrollTo(0, Math.max(0, a.getBoundingClientRect().top + scrollY - innerHeight / 2));
      return a.getAttribute('href');
    });
    await settle(400);
    const hubY = await y();
    R.check(`${p}: the hub scrolls down far enough to test (${hubY}px)`, hubY > 200, `scrollY ${hubY}`);

    // 1. Forward to a chapter: top.
    await page.click('[data-sb-test]');
    await settle();
    let now = await y();
    R.check(`${p}: tapping ${href} in the hub opens it at the top`, now < NEAR && (await page.evaluate(() => location.hash)) === href, `scrollY ${now}, hash ${await page.evaluate(() => location.hash)}`);

    // 2. Browser Back (= the Android back gesture): the hub where it was.
    await page.goBack();
    await settle(900);
    now = await y();
    R.check(`${p}: browser Back lands on the hub at the same place`, Math.abs(now - hubY) <= NEAR, `scrollY ${now}, expected ${hubY}`);

    // 3. Browser Forward: the chapter at the top again.
    await page.goForward();
    await settle(900);
    now = await y();
    R.check(`${p}: browser Forward opens the chapter where it was (the top)`, now < NEAR && (await page.evaluate(() => location.hash)) === href, `scrollY ${now}`);

    // 4. Scroll the chapter, then the page's own Hub button: the hub where it was.
    await page.evaluate(() => scrollTo(0, Math.min(600, document.documentElement.scrollHeight - innerHeight)));
    await settle(300);
    const chY = await y();
    await page.evaluate(() => scrollTo(0, scrollY - 1)); // a small upward scroll, so the bar shows if auto-hide is on
    await page.click(homeBtn);
    await settle(900);
    now = await y();
    R.check(`${p}: the bar's Hub button lands on the hub at the same place`, Math.abs(now - hubY) <= NEAR && chY > 50, `scrollY ${now}, expected ${hubY} (chapter was at ${chY})`);

    // 5. The same chapter again from the hub, as a forward move: the top, not where it was left.
    await page.click('[data-sb-test]');
    await settle();
    now = await y();
    R.check(`${p}: opening ${href} again from the hub starts at the top`, now < NEAR, `scrollY ${now}`);

    // 6. Back to the hub, off to another page, Back again: the hub's place survives.
    await page.goBack();
    await settle(900);
    now = await y();
    R.check(`${p}: Back from the chapter again lands on the hub at the same place`, Math.abs(now - hubY) <= NEAR, `scrollY ${now}, expected ${hubY}`);
    await page.evaluate(() => { location.href = '/blocks/settings/'; });
    await page.waitForLoadState('load');
    await settle(600);
    await page.goBack().catch(() => {});
    await page.waitForFunction(() => document.body?.dataset.tbReady === 'true' || document.body?.dataset.spReady === 'true', null, { timeout: 30000 });
    await settle(1500);
    now = await y();
    R.check(`${p}: Back from another page lands on the hub at the same place`, Math.abs(now - hubY) <= NEAR, `scrollY ${now}, expected ${hubY}`);

    R.check(`${p}: no page errors`, !log.pageErrors.length, log.pageErrors.join('\n'));
  } catch (err) {
    R.fail(`${p}: ran to the end`, String(err?.message || err).split('\n')[0]);
  } finally {
    await ctx.close();
  }
}
await browser.close();
process.exit(R.finish());
