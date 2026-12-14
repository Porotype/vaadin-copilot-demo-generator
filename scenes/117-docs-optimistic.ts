// Docs walkthrough: Optimistic Editing, an experimental feature. With it, a change in Edit mode shows in the view at
// once, and Copilot writes the pending changes to the code together, after a few seconds. Give the Phone field a
// helper text and a placeholder in Properties: the status bar above the toolbar counts down to the auto-save, next to
// its buttons (118 shows them). The setup turns on Copilot's experimental features and Optimistic Editing off camera
// (experimental); the change to ContactView.java is saved next to the take (source.diff), and the guard puts the
// file back. Step texts are in docs-content/content.py.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as app from './support/docs-app.ts';
import { END_HOLD, docsScene, zoomToFit } from './support/docs.ts';

const VIEW = app.javaFile('contacts/ui/ContactView.java');
const HELPER = 'With the country code';
const PLACEHOLDER = '+358 40 123 4567';

export default docsScene({
  name: '117-docs-optimistic',
  route: '/contact',
  mode: 'edit',
  experimental: ['optimistic-editing'],
  // Settings › Auto-save delay: 10 s instead of 5, so that the countdown reads in the clip (a take runs slower than
  // the clock).
  machineState: { optimisticAutoSaveDuration: 10, optimisticSaveMode: 'auto', optimisticStatusButtons: 'show' },

  async run(demo, { page, copilot, outDir }) {
    const original = await app.read('contacts/ui/ContactView.java');
    const phone = page.locator('vaadin-text-field').filter({ has: page.locator('label:text-is("Phone")') }).first();
    const props = copilot.panel('copilot-component-properties');
    const panelBox = page.locator('vaadin-popover:has(copilot-component-properties)').locator('[part="overlay"]').first();
    const status = page.locator('copilot-optimistic-status');
    await demo.placeCursor({ x: 760, y: 520 });

    demo.step('edit');
    await demo.zoom({ x: 620, y: 260 }, 1.8, { duration: 700 });
    await demo.click(phone, { anchor: { x: 0.7, y: 0.75 }, duration: 900 });
    const button = copilot.badge.locator('#properties-panel-btn');
    await demo.waitFor(button, { minMs: 300 });
    await demo.click(button, { duration: 600 });
    await demo.waitFor(props, { minMs: 300 });
    await zoomToFit(demo, panelBox, 2.0);
    const helper = props.locator('[data-test-prop-name="helperText"] input');
    await demo.click(helper, { anchor: { x: 0.3, y: 0.5 }, duration: 700 });
    await demo.type(HELPER, { perChar: 60 });
    await demo.press('Enter');
    const placeholder = props.locator('[data-test-prop-name="placeholder"] input');
    await demo.click(placeholder, { anchor: { x: 0.3, y: 0.5 }, duration: 600 });
    await demo.type(PLACEHOLDER, { perChar: 60 });
    await demo.press('Enter');
    // The view shows both at once; the code isn't written yet.
    await demo.waitFor(phone.locator('[slot="helper"]', { hasText: HELPER }), { timeout: 10_000, minMs: 300 });
    demo.outline(phone, { padding: 4 });
    await demo.hold(END_HOLD + 400);

    demo.step('pending');
    demo.clearOutline();
    // The countdown starts once the panel is closed.
    await demo.click(page.locator('vaadin-popover:has(copilot-component-properties) [aria-label="Close"]').first(), { duration: 600 });
    await demo.waitFor(status.getByText(/Auto saving in \d+ second/), { timeout: 10_000 });
    await zoomToFit(demo, status, 2.4, 800);
    // Off the status bar: pointing at its buttons pauses the countdown.
    await demo.moveTo({ x: 700, y: 560 }, { duration: 400 });
    demo.outline(status, { padding: 4 });
    await demo.hold(END_HOLD + 600);

    demo.step('saved');
    demo.clearOutline();
    // The countdown runs out and Copilot writes both changes, with a notification that lists them.
    const applied = page.getByText(/Applied 2 changes/).first();
    await demo.waitFor(applied, { timeout: 30_000 });
    // Pointing at the notification keeps it open; the drawn cursor follows below.
    const box = await page.locator('copilot-notifications-container [data-testid="message"] > div').filter({ has: applied }).last()
      .boundingBox({ timeout: 1000 }).catch(() => null);
    if (box) await page.mouse.move(box.x + box.width - 14, box.y + box.height - 8);
    await demo.waitFor(async () => (await app.read('contacts/ui/ContactView.java')) !== original, { timeout: 30_000 });
    // The field and the notification in one frame.
    const field = (await demo.rectOf(phone))!;
    if (box) {
      const x = Math.min(field.x, box.x) - 20, y = Math.min(field.y, box.y) - 20;
      await zoomToFit(demo, { x, y, w: Math.max(field.x + field.w, box.x + box.width) - x + 20, h: Math.max(field.y + field.h, box.y + box.height) - y + 20 }, 2.0, 800);
    } else await demo.unzoom({ duration: 800 });
    if (box) {
      await demo.moveTo({ x: box.x + box.width - 14, y: box.y + box.height - 8 }, { duration: 600 });
      demo.outline({ x: box.x, y: box.y, w: box.width, h: box.height }, { padding: 4 });
    }
    await demo.hold(END_HOLD + 1000);

    await writeFile(path.join(outDir, 'source.diff'), await app.diffOf(VIEW, original));
  },
});
