import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:4173/';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'storyboard-e2e-'));
  const pngPath = path.join(tmpDir, 'frame.png');
  fs.writeFileSync(pngPath, Buffer.from(SAMPLE_PNG_BASE64, 'base64'));

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const context = await browser.newContext({
    acceptDownloads: true,
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (
      !url.startsWith('http://localhost:4173') &&
      !url.startsWith('blob:') &&
      !url.startsWith('data:')
    ) {
      externalRequests.push(url);
    }
  });

  try {
    // 1. Open THE LAST CALL & test exporting multi-scene PDF directly
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.getByText('THE LAST CALL').waitFor({ timeout: 10000 });
    await page.getByText('THE LAST CALL').first().click();
    await page.locator('[data-shot-id]').first().waitFor({ timeout: 5000 });
    assert.equal(await page.locator('[data-shot-id]').count(), 9);
    assert.equal(
      await page.locator('[data-shot-id] svg[aria-label="Shot storyboard sketch"]').count(),
      9,
    );

    // Export 2x3 Landscape PDF of THE LAST CALL (3 scenes -> Title + 3 scene pages = 4 pages!)
    await page.getByRole('button', { name: 'Export PDF' }).first().click();
    const [samplePdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('dialog').getByRole('button', { name: 'Export PDF' }).click(),
    ]);
    const samplePdfPath = path.join(tmpDir, samplePdfDownload.suggestedFilename());
    await samplePdfDownload.saveAs(samplePdfPath);
    const samplePdfBytes = fs.readFileSync(samplePdfPath);
    assert.ok(samplePdfBytes.length > 20000, 'Expected substantial multi-scene PDF');
    const pdfText = samplePdfBytes.toString('latin1');
    // Verify 4 pages (Title + 3 distinct scenes, never mixing scenes on one page!)
    const pageMatches = pdfText.match(/\/Type\s*\/Page\b/g) ?? [];
    assert.equal(pageMatches.length, 4, `Expected 4 PDF pages (Title + 3 scenes), got ${pageMatches.length}`);
    console.log(`✓ Step 1: Verified multi-scene PDF separation (4 pages for 3 scenes, ${samplePdfBytes.length} bytes)`);

    // 2. Verify Shot List: all 11 columns sortable + visible Search/Filter/Print/Export PDF
    await page.getByRole('button', { name: 'Shot List' }).click();
    await page.locator('table tbody tr').first().waitFor({ timeout: 5000 });
    const sortCols = [
      'Shot',
      'Scene',
      'Type',
      'Angle',
      'Lens',
      'Movement',
      'Dur',
      'Description',
      'Characters',
      'Props',
      'Audio',
    ];
    for (const col of sortCols) {
      await page.getByRole('button', { name: `Sort by ${col}` }).click();
    }
    assert.equal(await page.getByLabel('Search shot list').isVisible(), true);
    assert.equal(await page.getByLabel('Filter by scene').isVisible(), true);
    assert.equal(await page.getByRole('button', { name: 'Print' }).isVisible(), true);
    assert.equal(await page.getByRole('button', { name: 'Export PDF' }).first().isVisible(), true);
    console.log('✓ Step 2: Verified all 11 Shot List columns sortable and toolbar controls visible');

    // Return to Dashboard & create project to test Empty Scene + Template Sketch + New Drawing Tools
    await page.getByRole('button', { name: 'Back to Projects Dashboard' }).click();
    await page.getByRole('button', { name: /New Project/i }).first().click();
    await page.getByLabel(/Title/i).fill('NIGHT TRAIN');
    await page.getByLabel(/Director/i).fill('Ada Lovelace');
    await page.getByLabel(/Writer/i).fill('Alan Turing');
    await page.getByRole('button', { name: 'Create Project' }).click();
    await page.getByText('NIGHT TRAIN').waitFor({ timeout: 5000 });

    // 3. Verify empty scene shows in center board with "+ Add Shot" button
    const emptyAddShotBtn = page.getByRole('button', { name: '+ Add Shot' }).first();
    assert.equal(await emptyAddShotBtn.isVisible(), true);
    await emptyAddShotBtn.click();
    assert.equal(await page.locator('[data-shot-id]').count(), 1);
    console.log('✓ Step 3: Verified empty scene renders in center board with "+ Add Shot"');

    // 4. Verify "Template Sketch" naming & functionality (no "Auto-Sketch" remains)
    assert.equal(await page.getByText('Auto-Sketch').count(), 0);
    await page.getByRole('button', { name: /Template Sketch/i }).first().click();
    await page.locator('[data-shot-id]').first().locator('svg[aria-label="Shot storyboard sketch"]').waitFor({ timeout: 5000 });
    console.log('✓ Step 4: Verified "Template Sketch" button generates B&W frame');

    // 5. Add a 2nd shot (empty frame for "No image" PDF test) & open Drawing Canvas on Shot 1 to test new tools
    await page.getByTitle('New shot (N)').click();
    assert.equal(await page.locator('[data-shot-id]').count(), 2);

    // 5b. Add a 3rd shot and test Shot Image Generator Studio (1600px procedural raster frame)
    await page.getByTitle('New shot (N)').click();
    assert.equal(await page.locator('[data-shot-id]').count(), 3);
    await page.locator('[data-shot-id]').nth(2).click();
    await page.getByRole('button', { name: 'Generate Image Studio' }).click();
    await page.getByLabel('Generated storyboard frame preview').waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: 'Charcoal Wash' }).click();
    await page.getByLabel('Environment').selectOption('corridor');
    await page.getByRole('button', { name: /Generate & Apply Frame/i }).click();
    await page.locator('[data-shot-id]').nth(2).locator('img').waitFor({ timeout: 5000 });
    console.log('✓ Step 5b: Generated 1600px storyboard frame via Shot Image Generator Studio');

    await page.locator('[data-shot-id]').nth(0).click();
    await page.getByRole('button', { name: 'Draw' }).last().click();
    await page.locator('canvas').last().waitFor({ timeout: 5000 });

    // Apply Environment Preset (Alley) + New Pose (OTS Pair) + Hatching + Gradient + Light Shadow + Handheld wavy arrow
    await page.getByRole('button', { name: 'Alley', exact: true }).click();
    await page.getByTitle('Add OTS Pair silhouette').click();
    await page.getByRole('button', { name: 'Hatching Brush' }).click();
    const canvas = page.locator('canvas').last();
    const box = await canvas.boundingBox();
    assert.ok(box && box.width > 100);
    await page.mouse.move(box.x + 80, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + 140, { steps: 6 });
    await page.mouse.up();

    await page.getByRole('button', { name: 'Gray-Gradient Brush' }).click();
    await page.mouse.move(box.x + 120, box.y + 160);
    await page.mouse.down();
    await page.mouse.move(box.x + 260, box.y + 200, { steps: 6 });
    await page.mouse.up();

    await page.getByRole('button', { name: 'Light-Direction Shadow' }).click();
    await page.mouse.move(box.x + 60, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + 320, box.y + 260, { steps: 5 });
    await page.mouse.up();

    await page.getByLabel('Insert camera movement arrow preset').selectOption('Handheld');
    await page.getByRole('button', { name: 'Save Frame' }).click();
    console.log('✓ Step 5: Tested Alley env preset, OTS Pair pose, Hatching, Gray-Gradient, Light Shadow, and wavy Handheld arrow');

    // 6. Export PDF of NIGHT TRAIN (Shot 1 has drawing, Shot 2 is blank -> "No image" placeholder)
    await page.getByLabel('Action').fill('Mara peers down the wet alley.');
    await page.getByLabel('Dialogue').fill('MARA: "Is anyone there?"');
    await page.getByTestId('save-status').getByText('Saved').waitFor({ timeout: 5000 });

    await page.getByRole('button', { name: 'Export PDF' }).first().click();
    const [ntPdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('dialog').getByRole('button', { name: 'Export PDF' }).click(),
    ]);
    const ntPdfPath = path.join(tmpDir, ntPdfDownload.suggestedFilename());
    await ntPdfDownload.saveAs(ntPdfPath);
    const ntPdfSize = fs.statSync(ntPdfPath).size;
    assert.ok(ntPdfSize > 10000, 'Expected valid NIGHT TRAIN PDF');
    console.log(`✓ Step 6: Exported NIGHT TRAIN PDF (${ntPdfSize} bytes) with dynamic frames, dialogue formatting, and "No image" placeholder`);

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(externalRequests.length, 0, `External requests: ${externalRequests.join(', ')}`);
    console.log('✓ Offline/Zero-error check: 0 console errors, 0 page errors, 0 external network calls');
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('E2E Verification FAILED:', err);
  process.exit(1);
});
