// Docs walkthrough: the Documentation panel. Select a field and open Documentation in the toolbar: the panel
// shows that component's page from vaadin.com/docs, by section. Copilot as it is, in the docs app's form.
// Step texts are in docs-content/content.py.
import { END_HOLD, docsScene, zoomToFit } from './support/docs.ts';

export default docsScene({
  name: '111-docs-documentation',
  route: '/contact',
  mode: 'edit',
  editsSources: false,

  async run(demo, { page, copilot }) {
    const phone = page.locator('vaadin-text-field').filter({ has: page.locator('label:text-is("Phone")') }).first();
    const docs = copilot.panel('copilot-docs');
    const panelBox = page.locator('vaadin-dialog[data-panel-tag="copilot-docs"] [part="overlay"]').first();
    await demo.placeCursor({ x: 760, y: 520 });

    demo.step('open');
    await demo.zoom({ x: 900, y: 450 }, 1.3, { duration: 700 });
    await demo.click(phone, { anchor: { x: 0.7, y: 0.75 }, duration: 900 });
    await demo.waitFor(copilot.badge, { minMs: 400 });
    await demo.click(copilot.panelButton('copilot-docs'), { duration: 900 });
    // The page comes from vaadin.com/docs: wait for its sections.
    await demo.waitFor(docs.getByText('Validation', { exact: true }), { timeout: 30_000, minMs: 600 });
    // The field and the panel in one frame: which component the page is about, and the page. (The badge sits
    // over the field's label: include the space above it.)
    const field = (await demo.rectOf(phone))!, box = (await demo.rectOf(panelBox))!;
    const x = Math.min(field.x, box.x), y = field.y - 40;
    await zoomToFit(demo, { x, y, w: Math.max(field.x + field.w, box.x + box.w) - x, h: box.y + box.h - y }, 1.6);
    demo.outline(panelBox, { padding: 2 });
    await demo.hold(END_HOLD + 400);

    demo.step('section');
    demo.clearOutline();
    await zoomToFit(demo, panelBox, 1.8);
    const section = docs.getByText('Validation', { exact: true }).first();
    await demo.click(section, { anchor: { x: 0.3, y: 0.5 }, duration: 800 });
    await demo.hold(1200);
    await demo.moveTo(panelBox, { anchor: { x: 0.85, y: 0.85 }, duration: 600 });
    demo.outline(panelBox, { padding: 2 });
    await demo.hold(END_HOLD + 600);
  },
});
