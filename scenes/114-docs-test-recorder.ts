// Docs walkthrough: the UI Test Recorder, in Test mode. Record filling in the contact form and saving it, then
// generate a TestBench test from the recording. Saving the test needs Copilot signed in to a Vaadin account; it
// writes the test under src/test/java and adds the TestBench dependency to pom.xml, which the guard puts back.
// The generated test is saved next to the take (test.java). Step texts are in docs-content/content.py.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as app from './support/docs-app.ts';
import { END_HOLD, docsScene, zoomToFit } from './support/docs.ts';

const TESTS = path.join(app.APP_DIR, 'src/test/java');

async function javaFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = await Promise.all(entries.map(e => (e.isDirectory() ? javaFiles(path.join(dir, e.name)) : e.name.endsWith('.java') ? [path.join(dir, e.name)] : [])));
  return files.flat();
}

export default docsScene({
  name: '114-docs-test-recorder',
  route: '/contact',
  mode: 'play',

  async run(demo, { page, copilot, outDir }) {
    const before = new Set(await javaFiles(TESTS));
    const recorder = copilot.panel('copilot-test-bench-test-generator-panel');
    const panelBox = page.locator('vaadin-dialog[data-panel-tag="copilot-test-bench-test-generator-panel"] [part="overlay"]').first();
    const field = (label: string) => page.locator('vaadin-text-field').filter({ has: page.locator(`label:text-is("${label}")`) }).first();
    const button = (text: string) => page.locator('vaadin-button:visible', { hasText: new RegExp(`^\\s*${text}\\s*$`) });
    await demo.placeCursor({ x: 760, y: 520 });

    demo.step('open');
    await demo.zoom({ x: 1000, y: 600 }, 1.6, { duration: 700 });
    await demo.click(copilot.modeButton('test'), { duration: 900 });
    await demo.waitFor(async () => (await copilot.mode()) === 'test', { timeout: 5000, minMs: 300 });
    // Copilot remembers open panels: open the recorder only if it isn't.
    if (!(await recorder.isVisible())) await demo.click(copilot.panelButton('copilot-test-bench-test-generator-panel'), { duration: 800 });
    await demo.waitFor(button('Start Recording'), { minMs: 400 });
    await zoomToFit(demo, panelBox, 1.9);
    demo.outline(panelBox, { padding: 2 });
    await demo.hold(END_HOLD + 400);

    demo.step('record');
    demo.clearOutline();
    await demo.click(button('Start Recording').first(), { duration: 700 });
    await demo.waitFor(button('Stop Recording').first(), { minMs: 300 });
    // The form and the panel, as the steps fill the list.
    await demo.unzoom({ duration: 700 });
    await demo.click(field('First name'), { anchor: { x: 0.5, y: 0.75 }, duration: 800 });
    await demo.type('Ada', { perChar: 90 });
    await demo.click(field('Last name'), { anchor: { x: 0.5, y: 0.75 }, duration: 600 });
    await demo.type('Lovelace', { perChar: 80 });
    await demo.click(button('Save').first(), { duration: 700 });
    await demo.waitFor(recorder.getByText('Expected text: Contact saved'), { timeout: 10_000, minMs: 800 });
    await zoomToFit(demo, panelBox, 1.9);
    demo.outline(panelBox, { padding: 2 });
    await demo.hold(END_HOLD + 800);

    demo.step('generate');
    demo.clearOutline();
    await demo.click(button('Stop Recording').first(), { duration: 700 });
    await demo.waitFor(recorder.getByText('Class Name'), { minMs: 600 });
    // Copilot suggests the class (the view's name plus IT); the test method's name is yours to give.
    await demo.click(recorder.locator('vaadin-text-field[label="Method Name"] input').first(), { duration: 700 });
    await demo.type('savesContact', { perChar: 70 });
    await demo.hold(300);
    await demo.click(recorder.locator('vaadin-button', { hasText: /^\s*Save\s*$/ }).first(), { duration: 800 });
    const created = page.getByText('Test has been created successfully');
    await demo.waitFor(created, { timeout: 60_000 });
    // Copilot dismisses the notification after a few seconds, which a take's slow frames make a moment of
    // video. Pointing at it pauses that: the real mouse goes there at once, the drawn cursor follows.
    const notification = page.locator('copilot-notifications-container [data-testid="message"] > div').filter({ has: created }).last();
    const box = await notification.boundingBox({ timeout: 1000 }).catch(() => null);
    if (box) await page.mouse.move(box.x + box.width - 14, box.y + box.height - 8);
    // The notification, with a link to the new test, is outside the panel: show both.
    await demo.unzoom({ duration: 700 });
    if (box) await demo.moveTo({ x: box.x + box.width - 14, y: box.y + box.height - 8 }, { duration: 500 });
    demo.outline(box ? { x: box.x, y: box.y, w: box.width, h: box.height } : created, { padding: 4 });
    await demo.hold(END_HOLD + 1000);

    const test = (await javaFiles(TESTS)).find(f => !before.has(f));
    if (!test) throw new Error('the recorder wrote no test under src/test/java');
    await writeFile(path.join(outDir, 'test.java'), `// ${path.relative(app.APP_DIR, test)}\n${await readFile(test, 'utf8')}`);
  },
});
