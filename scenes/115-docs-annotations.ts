// Docs walkthrough: Annotations, an experimental feature in Test mode. Comment on a component (the Phone field),
// and see the comment listed, with its actions. The setup turns on Copilot's experimental features and Annotations
// off camera (experimental: the copilotExperimentalFeatures flag, which the setup takes back afterwards). Copilot
// keeps the comments in vaadin-copilot-comments.json in the project; the guard removes it. Step texts are in
// docs-content/content.py.
import { END_HOLD, docsScene, zoomToFit } from './support/docs.ts';

const COMMENT = 'Show the expected format, like +358 40 123 4567';

export default docsScene({
  name: '115-docs-annotations',
  route: '/contact',
  mode: 'test',
  experimental: ['annotations'],

  async run(demo, { page, copilot }) {
    const panel = copilot.panel('copilot-comments-panel');
    const panelBox = page.locator('vaadin-dialog[data-panel-tag="copilot-comments-panel"] [part="overlay"]').first();
    const form = page.locator('copilot-new-comment').first();
    const formBox = page.locator('vaadin-dialog:has(copilot-new-comment) [part="overlay"]').first();
    const phone = page.locator('vaadin-text-field').filter({ has: page.locator('label:text-is("Phone")') }).first();
    await demo.placeCursor({ x: 760, y: 520 });

    demo.step('open');
    await demo.zoom({ x: 1000, y: 600 }, 1.6, { duration: 700 });
    if (!(await panel.isVisible())) await demo.click(copilot.panelButton('copilot-comments-panel'), { duration: 900 });
    await demo.waitFor(panel.getByText('No comments yet'), { minMs: 400 });
    await zoomToFit(demo, panelBox, 1.9);
    demo.outline(panelBox, { padding: 2 });
    await demo.hold(END_HOLD + 400);

    demo.step('add');
    demo.clearOutline();
    await demo.click(panel.locator('vaadin-button', { hasText: 'Add Comment' }).first(), { duration: 700 });
    await demo.waitFor(form, { minMs: 400 });
    // The component and the form in one frame.
    await demo.unzoom({ duration: 700 });
    await demo.click(phone, { anchor: { x: 0.6, y: 0.75 }, duration: 900 });
    await demo.waitFor(form.getByText('Selected Components (1)'), { minMs: 400 });
    await demo.click(form.locator('vaadin-text-area textarea').first(), { duration: 800 });
    await demo.type(COMMENT, { perChar: 45 });
    demo.outline(formBox, { padding: 2 });
    await demo.hold(END_HOLD + 400);

    demo.step('listed');
    demo.clearOutline();
    await demo.click(page.locator('vaadin-button:visible', { hasText: /^\s*Add\s*$/ }).last(), { duration: 800 });
    const item = panel.locator('li', { hasText: COMMENT }).first();
    await demo.waitFor(item, { timeout: 15_000, minMs: 500 });
    await zoomToFit(demo, panelBox, 1.9);
    // Pointing at a comment shows its actions: resolve, fix with AI, edit, delete.
    await demo.moveTo(item, { anchor: { x: 0.35, y: 0.5 }, duration: 800 });
    demo.outline(item, { padding: 2 });
    await demo.hold(END_HOLD + 800);
  },
});
