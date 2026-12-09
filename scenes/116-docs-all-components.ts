// Docs walkthrough: All Components, an experimental feature. Create Component Gallery in the ⋮ menu writes a
// gallery view into the project (no AI involved); in it, pick the groups of components and generate their
// examples: every component the app can use, with its variants and states. Without hot swap of new classes (the
// docs app has no IDE plugin), Copilot can't load the new view and asks for a restart: that restart is off camera.
// The setup turns on Copilot's experimental features and All Components off camera (experimental); the guard
// removes the generated view afterwards. Step texts are in docs-content/content.py.
import type { Page } from 'playwright';
import type { Copilot } from '../director/copilot.ts';
import * as app from './support/docs-app.ts';
import { END_HOLD, docsScene, hideAccount, zoomToFit } from './support/docs.ts';

/** Hides Copilot's notifications: a style in every shadow root (a page-level one doesn't reach them). */
async function hideNotifications(page: Page) {
  await page.evaluate(() => {
    const roots: Array<Document | ShadowRoot> = [document];
    for (let i = 0; i < roots.length; i++) {
      for (const el of roots[i].querySelectorAll('*')) if (el.shadowRoot) roots.push(el.shadowRoot);
    }
    for (const root of roots) {
      const style = document.createElement('style');
      style.className = 'docs-no-notifications';
      style.textContent = 'copilot-notifications-container { visibility: hidden !important; }';
      (root instanceof Document ? root.head : root).appendChild(style);
    }
  });
}

/** Restarts the app, as Copilot asks, and reloads the page. Off camera. */
async function restartApp(page: Page, copilot: Copilot) {
  await page.keyboard.press('Escape');
  await app.apply();
  await app.restart();
  await page.reload();
  await copilot.ready();
  await page.waitForTimeout(1500);
  for (const close of await page.locator('copilot-notifications-container vaadin-button').all()) await close.click({ force: true }).catch(() => {});
  await hideAccount(page);
}

export default docsScene({
  name: '116-docs-all-components',
  route: '/contact',
  mode: 'play',
  experimental: ['all-components'],

  async run(demo, { page, copilot }) {
    const menuArea = { x: 1080, y: 560 };
    const rest = { x: 760, y: 420 };
    const create = copilot.devtoolsItem('Create Component Gallery');
    const restart = copilot.devtoolsItem('Restart to Open Component Gallery');
    const open = copilot.devtoolsItem('Open Component Gallery');
    const groups = page.locator('vaadin-checkbox').first().locator('xpath=../..');
    const generate = page.locator('vaadin-button', { hasText: 'Generate selected components' }).first();
    await demo.placeCursor(rest);

    demo.step('create');
    await demo.zoom(menuArea, 1.9, { duration: 800 });
    await demo.click(copilot.devtoolsButton, { duration: 900 });
    await demo.waitFor(create, { minMs: 500 });
    await demo.click(create, { anchor: { x: 0.3, y: 0.5 }, duration: 800 });
    // Without hot swap, Copilot can't load the new view's route: it asks for a restart.
    await demo.waitFor(restart, { timeout: 30_000, minMs: 800 });
    demo.outline(restart, { padding: 2 });
    await demo.hold(END_HOLD + 800);

    demo.between();
    demo.clearOutline();
    await restartApp(page, copilot);
    await demo.unzoom({ duration: 200 });
    await demo.placeCursor(rest);

    demo.step('gallery');
    await demo.zoom(menuArea, 1.9, { duration: 800 });
    await demo.click(copilot.devtoolsButton, { duration: 900 });
    await demo.waitFor(open, { timeout: 15_000, minMs: 400 });
    await demo.click(open, { anchor: { x: 0.3, y: 0.5 }, duration: 700 });
    await demo.waitFor(async () => new URL(page.url()).pathname.includes('__copilot'), { timeout: 30_000 });
    await page.keyboard.press('Escape');
    await demo.unzoom({ duration: 700 });
    await demo.waitFor(page.getByText('Vaadin (', { exact: false }).first(), { timeout: 30_000, minMs: 600 });
    await demo.moveTo(groups, { anchor: { x: 0.5, y: 1.6 }, duration: 600 });
    demo.outline(groups, { padding: 6 });
    await demo.hold(END_HOLD + 600);

    demo.step('generate');
    demo.clearOutline();
    // Copilot then also warns "Restart the server before opening it", though the gallery is already reloaded
    // (findings.md): no notifications in this step.
    await hideNotifications(page);
    await demo.click(generate, { duration: 800 });
    // Copilot writes the examples into the view (a change of a loaded class, which hot-swaps) and reloads it.
    const vaadinTab = page.locator('vaadin-tab', { hasText: /^\s*Vaadin\s*$/ }).first();
    await demo.waitFor(vaadinTab, { timeout: 60_000 });
    await hideNotifications(page); // again: the reload dropped the styles
    await demo.hold(800);
    await demo.click(vaadinTab, { duration: 800 });
    await page.waitForLoadState('networkidle').catch(() => {});
    await demo.hold(600);
    // The first examples, at a size that reads in the docs.
    await zoomToFit(demo, { x: 0, y: 50, w: 1230, h: 650 }, 1.6, 900);
    await demo.moveTo({ x: 820, y: 560 }, { duration: 700 });
    await demo.hold(END_HOLD + 1500);
    for (const close of await page.locator('copilot-notifications-container vaadin-button').all()) await close.click({ force: true }).catch(() => {});
  },
});
