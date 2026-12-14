// Docs walkthrough: Optimistic Editing in manual save mode. Change the Phone field's helper text, open the settings
// from the status bar's gear (the Optimistic Update tab), switch Save mode to Manual: the countdown gives way to a
// Submit button, and Copilot writes the change when you click it. The setup turns on Copilot's experimental features
// and Optimistic Editing off camera (experimental), and starts in auto mode; the change to ContactView.java is saved
// next to the take (source.diff), and the guard puts the file back. Step texts are in docs-content/content.py.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as app from './support/docs-app.ts';
import { END_HOLD, docsScene, zoomToFit } from './support/docs.ts';

const VIEW = app.javaFile('contacts/ui/ContactView.java');
const HELPER = 'With the country code';

export default docsScene({
  name: '119-docs-optimistic-manual',
  route: '/contact',
  mode: 'edit',
  experimental: ['optimistic-editing'],
  // A long delay, so that nothing is saved before the switch to manual.
  machineState: { optimisticAutoSaveDuration: 60, optimisticSaveMode: 'auto', optimisticStatusButtons: 'show' },

  async run(demo, { page, copilot, outDir }) {
    const original = await app.read('contacts/ui/ContactView.java');
    const phone = page.locator('vaadin-text-field').filter({ has: page.locator('label:text-is("Phone")') }).first();
    const props = copilot.panel('copilot-component-properties');
    const status = page.locator('copilot-optimistic-status');
    const settings = copilot.panel('copilot-settings-panel');
    const settingsBox = settings.locator('xpath=..');
    const saveMode = settings.locator('[data-test-id="optimistic-save-mode-setting"]');
    await demo.placeCursor({ x: 760, y: 520 });

    demo.step('edit');
    await demo.click(phone, { anchor: { x: 0.7, y: 0.75 }, duration: 900 });
    const button = copilot.badge.locator('#properties-panel-btn');
    await demo.waitFor(button, { minMs: 300 });
    await demo.click(button, { duration: 600 });
    await demo.waitFor(props, { minMs: 300 });
    await demo.click(props.locator('[data-test-prop-name="helperText"] input'), { anchor: { x: 0.3, y: 0.5 }, duration: 700 });
    await demo.type(HELPER, { perChar: 40 });
    await demo.press('Enter');
    await demo.waitFor(phone.locator('[slot="helper"]', { hasText: HELPER }), { timeout: 10_000, minMs: 300 });
    await demo.click(page.locator('vaadin-popover:has(copilot-component-properties) [aria-label="Close"]').first(), { duration: 600 });
    await demo.waitFor(status.getByText(/Auto saving in \d+ second/), { timeout: 10_000 });
    await zoomToFit(demo, status, 2.4, 800);
    const gear = page.locator('#copilot-optimistic-settings-button');
    await demo.moveTo(gear, { duration: 600 });
    demo.outline(gear, { padding: 2 });
    await demo.hold(END_HOLD);

    demo.step('settings');
    demo.clearOutline();
    await demo.click(gear, { duration: 300 });
    await demo.waitFor(saveMode, { timeout: 10_000, minMs: 300 });
    await zoomToFit(demo, settingsBox, 2.0, 800);
    await demo.click(saveMode.locator('vaadin-select'), { duration: 700 });
    const manual = page.locator('vaadin-select-item, vaadin-item').filter({ hasText: /^\s*Manual\s*$/ }).first();
    await demo.waitFor(manual, { minMs: 400 });
    await demo.click(manual, { duration: 600 });
    // Auto-save delay no longer applies.
    demo.outline(saveMode, { padding: 2 });
    await demo.hold(END_HOLD + 600);

    demo.step('manual');
    demo.clearOutline();
    await demo.click(page.locator('vaadin-dialog[data-panel-tag="copilot-settings-panel"] [aria-label="Close"]').first(), { duration: 500 });
    const submit = page.locator('#copilot-optimistic-submit-button');
    await demo.waitFor(submit, { timeout: 10_000, minMs: 300 });
    await zoomToFit(demo, status, 2.4, 800);
    await demo.moveTo({ x: 700, y: 560 }, { duration: 400 });
    demo.outline(submit, { padding: 2 });
    await demo.hold(END_HOLD + 400);

    demo.step('submit');
    demo.clearOutline();
    await demo.click(submit, { duration: 600 });
    // With one change, the notification is that change's message.
    const applied = page.locator('copilot-notifications-container').getByText(/Helper text changed from empty/).first();
    await demo.waitFor(applied, { timeout: 30_000 });
    const box = await page.locator('copilot-notifications-container [data-testid="message"] > div').filter({ has: page.getByText(/Helper text changed from empty/) }).last()
      .boundingBox({ timeout: 1000 }).catch(() => null);
    if (box) await page.mouse.move(box.x + box.width - 14, box.y + box.height - 8);
    await demo.waitFor(async () => (await app.read('contacts/ui/ContactView.java')) !== original, { timeout: 30_000 });
    const field = (await demo.rectOf(phone))!;
    if (box) {
      const x = Math.min(field.x, box.x) - 20, y = Math.min(field.y, box.y) - 20;
      await zoomToFit(demo, { x, y, w: Math.max(field.x + field.w, box.x + box.width) - x + 20, h: Math.max(field.y + field.h, box.y + box.height) - y + 20 }, 2.0, 800);
      await demo.moveTo({ x: box.x + box.width - 14, y: box.y + box.height - 8 }, { duration: 600 });
      demo.outline({ x: box.x, y: box.y, w: box.width, h: box.height }, { padding: 4 });
    } else await demo.unzoom({ duration: 800 });
    await demo.hold(END_HOLD + 1000);

    await writeFile(path.join(outDir, 'source.diff'), await app.diffOf(VIEW, original));
  },
});
