// Docs walkthrough: the Theme Editor, on the app's Aura theme (the @StyleSheet annotations on Application, as
// start.vaadin.com writes them). Change the accent color for the whole app in Global, then the border radius of
// every button in Selection. Copilot writes theme-editor.css next to styles.css and imports it there; the take
// saves that as source.diff, and the guard removes it. The light take changes "Accent – Light", the dark take
// "Accent – Dark": each shows the color of its own scheme. Step texts are in docs-content/content.py.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as app from './support/docs-app.ts';
import { END_HOLD, THEME, docsScene, zoomToFit } from './support/docs.ts';

const RESOURCES = path.join(app.APP_DIR, 'src/main/resources/META-INF/resources');
const ACCENT = THEME === 'dark' ? 'Accent – Dark' : 'Accent – Light';
const COLOR = 'Violet';

export default docsScene({
  name: '112-docs-theme',
  route: '/contact',
  mode: 'edit',

  async run(demo, { page, copilot, outDir }) {
    const styles = await readFile(path.join(RESOURCES, 'styles.css'), 'utf8');
    const editor = copilot.panel('copilot-theme-editor-panel');
    const panelBox = page.locator('vaadin-dialog[data-panel-tag="copilot-theme-editor-panel"] [part="overlay"]').first();
    const tab = (name: string) => editor.locator('vaadin-tab', { hasText: name }).first();
    const save = page.locator('vaadin-button', { hasText: /^\s*Save\s*$/ }).first();
    const buttons = page.locator('vaadin-horizontal-layout:has(> vaadin-button)').first();
    const form = page.locator('vaadin-form-layout').first();
    await demo.placeCursor({ x: 760, y: 520 });

    demo.step('open');
    await demo.zoom({ x: 1000, y: 560 }, 1.6, { duration: 700 });
    await demo.click(copilot.panelButton('copilot-theme-editor-panel'), { duration: 900 });
    await demo.waitFor(tab('Global'), { minMs: 400 });
    await demo.click(tab('Global'), { duration: 700 });
    await demo.waitFor(editor.getByText('Color Scheme', { exact: true }), { minMs: 500 });
    await zoomToFit(demo, panelBox, 1.9);
    demo.outline(panelBox, { padding: 2 });
    await demo.hold(END_HOLD + 400);

    demo.step('accent');
    demo.clearOutline();
    const accent = editor.locator(`vaadin-select[label="${ACCENT}"]`).first();
    await demo.click(accent, { anchor: { x: 0.5, y: 0.7 }, duration: 700 });
    const item = page.locator('vaadin-item:visible', { hasText: COLOR }).first();
    await demo.waitFor(item, { minMs: 400 });
    await demo.click(item, { duration: 700 });
    await demo.waitFor(async () => (await readFile(path.join(RESOURCES, 'theme-editor.css'), 'utf8').catch(() => '')).includes('--aura-accent-color'), { timeout: 15_000, minMs: 600 });
    // The accent is on the form's buttons and focus rings.
    await zoomToFit(demo, form, 1.8, 800);
    demo.outline(save, { padding: 6 });
    await demo.hold(END_HOLD + 600);

    demo.step('component');
    demo.clearOutline();
    await demo.click(save, { anchor: { x: 0.5, y: 0.5 }, duration: 800 });
    await demo.waitFor(copilot.badge, { minMs: 300 });
    await demo.click(tab('Selection'), { duration: 700 });
    await demo.waitFor(editor.getByText('All Buttons'), { minMs: 400 });
    // The root element's border radius: a slider and a text field.
    const radius = editor.locator('[data-testid="Root element"] [data-testid="border-radius"] vaadin-text-field input').first();
    await demo.click(radius, { duration: 800 });
    await radius.selectText();
    await demo.type('0', { perChar: 120 });
    await demo.press('Enter');
    await demo.waitFor(async () => /border-radius/.test(await readFile(path.join(RESOURCES, 'theme-editor.css'), 'utf8').catch(() => '')), { timeout: 15_000, minMs: 800 });
    await zoomToFit(demo, buttons, 2.6, 800);
    await demo.moveTo({ x: 700, y: 560 }, { duration: 400 });
    demo.outline(buttons, { padding: 6 });
    await demo.hold(END_HOLD + 600);

    const css = await readFile(path.join(RESOURCES, 'theme-editor.css'), 'utf8').catch(() => '');
    const after = await readFile(path.join(RESOURCES, 'styles.css'), 'utf8');
    await writeFile(path.join(outDir, 'source.diff'), `--- styles.css (before)\n${styles}\n+++ styles.css (after)\n${after}\n+++ theme-editor.css\n${css}`);
  },
});
