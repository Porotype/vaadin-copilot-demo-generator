// Docs walkthrough: Optimistic Editing, the status bar's buttons. With two pending changes (the Phone field's helper
// text and placeholder, made off the clip's focus in the first step), open the list of pending changes, then the
// source changes, and discard them: the field goes back as it was and no code is written. Pointing at the buttons or
// opening their popovers pauses the auto-save ("Auto save is paused"), so nothing is saved under the take. The setup
// turns on Copilot's experimental features and Optimistic Editing off camera (experimental). Step texts are in
// docs-content/content.py.
import * as app from './support/docs-app.ts';
import { END_HOLD, docsScene, zoomToFit } from './support/docs.ts';

const HELPER = 'With the country code';
const PLACEHOLDER = '+358 40 123 4567';

export default docsScene({
  name: '118-docs-optimistic-review',
  route: '/contact',
  mode: 'edit',
  experimental: ['optimistic-editing'],
  // A long delay, so that nothing is saved between the steps.
  machineState: { optimisticAutoSaveDuration: 60, optimisticSaveMode: 'auto', optimisticStatusButtons: 'show' },

  async run(demo, { page, copilot }) {
    const original = await app.read('contacts/ui/ContactView.java');
    const phone = page.locator('vaadin-text-field').filter({ has: page.locator('label:text-is("Phone")') }).first();
    const props = copilot.panel('copilot-component-properties');
    const status = page.locator('copilot-optimistic-status');
    const popover = (id: string) => page.locator(`vaadin-popover#${id}`).locator('[part="overlay"]').first();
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
    await demo.click(props.locator('[data-test-prop-name="placeholder"] input'), { anchor: { x: 0.3, y: 0.5 }, duration: 600 });
    await demo.type(PLACEHOLDER, { perChar: 40 });
    await demo.press('Enter');
    await demo.waitFor(phone.locator('[slot="helper"]', { hasText: HELPER }), { timeout: 10_000, minMs: 300 });
    await demo.click(page.locator('vaadin-popover:has(copilot-component-properties) [aria-label="Close"]').first(), { duration: 600 });
    await demo.waitFor(status.getByText(/Auto saving in \d+ second/), { timeout: 10_000 });
    await zoomToFit(demo, status, 2.4, 800);
    await demo.moveTo({ x: 700, y: 560 }, { duration: 400 });
    demo.outline(status, { padding: 4 });
    await demo.hold(END_HOLD);

    demo.step('changes');
    demo.clearOutline();
    const changes = page.locator('#copilot-optimistic-changes-button');
    await demo.click(changes, { duration: 700 });
    const changesBox = popover('copilot-optimistic-changes-popover');
    await demo.waitFor(changesBox, { minMs: 300 });
    await demo.waitFor(status.getByText('Auto save is paused'), { timeout: 5000 });
    // The list and the status bar under it.
    const a = (await demo.rectOf(changesBox))!, b = (await demo.rectOf(status))!;
    const x = Math.min(a.x, b.x) - 16, y = a.y - 16;
    await zoomToFit(demo, { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x + 16, h: b.y + b.h - y + 16 }, 2.2, 800);
    demo.outline(changesBox, { padding: 2 });
    await demo.hold(END_HOLD + 600);

    demo.step('source');
    demo.clearOutline();
    await demo.click(page.locator('#copilot-optimistic-changes-popover-close'), { duration: 500 });
    await demo.click(page.locator('#copilot-optimistic-diff-button'), { duration: 600 });
    const diffBox = popover('copilot-optimistic-diff-popover');
    // The popover's contents are slotted: search the popover, not its overlay part.
    const added = page.locator('vaadin-popover#copilot-optimistic-diff-popover .bg-teal-3');
    await demo.waitFor(added.first(), { timeout: 20_000 });
    // The whole file is in the diff: scroll its added lines into the middle.
    await added.first().evaluate(e => e.scrollIntoView({ block: 'center' }));
    await demo.hold(300);
    // The two lines Copilot adds (it also adds blank lines, findings.md), with the file name and the code around them.
    const lines = added.filter({ hasText: 'phone.set' });
    const box = (await demo.rectOf(diffBox))!;
    const first = (await demo.rectOf(lines.first()))!, last = (await demo.rectOf(lines.last()))!;
    await zoomToFit(demo, { x: box.x, y: first.y - 120, w: box.w, h: last.y + last.h - first.y + 240 }, 2.2, 800);
    demo.outline({ x: first.x, y: first.y, w: first.w, h: last.y + last.h - first.y }, { padding: 2 });
    await demo.hold(END_HOLD + 1000);

    demo.step('discard');
    demo.clearOutline();
    await demo.click(page.locator('#copilot-optimistic-diff-popover-close'), { duration: 500 });
    await zoomToFit(demo, status, 2.4, 600);
    await demo.click(page.locator('#copilot-optimistic-discard-button'), { duration: 600 });
    const discardBox = popover('copilot-optimistic-discard-popover');
    await demo.waitFor(discardBox, { minMs: 600 });
    demo.outline(discardBox, { padding: 2 });
    await demo.hold(1200);
    demo.clearOutline();
    await demo.click(page.locator('#copilot-optimistic-discard-confirm'), { duration: 600 });
    await demo.waitFor(async () => !(await status.isVisible()), { timeout: 10_000 });
    // The field is back as it was, and the code was never changed.
    await demo.waitFor(async () => !(await phone.locator('[slot="helper"]', { hasText: HELPER }).isVisible()), { timeout: 10_000 });
    await demo.press('Escape');
    await zoomToFit(demo, phone, 2.0, 800);
    await demo.moveTo({ x: 900, y: 600 }, { duration: 400 });
    demo.outline(phone, { padding: 4 });
    if ((await app.read('contacts/ui/ContactView.java')) !== original) throw new Error('Discard wrote the view');
    await demo.hold(END_HOLD + 600);
  },
});
