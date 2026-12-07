const assert = require('node:assert/strict');
const playwright = require('playwright');

const base = process.env.RCX_QA_URL || 'http://127.0.0.1:8123';
const engine = process.env.RCX_QA_ENGINE || 'chromium';

async function checkCareersSubmission() {
  const origin = new URL(base).origin;
  const browser = await playwright[engine].launch(engine === 'chromium' ? { channel: 'chrome' } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
    await page.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(new URL('/join-us/', base).href);
    const form = page.locator('.rcx-form');
    const action = await form.evaluate((element) => element.action);
    const submissions = [];
    await page.route(action, async (route) => {
      assert.equal(route.request().method(), 'POST');
      const payload = await new Response(route.request().postDataBuffer(), {
        headers: { 'Content-Type': route.request().headers()['content-type'] },
      }).formData();
      assert.equal(payload.get('enquiry_type'), 'Job Enquiry');
      assert.equal(payload.get('attachment').name, 'test-resume.pdf');
      submissions.push(payload.get('submission_id'));
      const success = submissions.length > 1;
      await route.fulfill({
        status: success ? 200 : 502,
        json: { success },
        headers: { 'Access-Control-Allow-Origin': origin },
      });
    });

    const fields = { name: 'RCX QA', email: 'qa@example.com', phone: '0123456789', message: 'Mocked submission.' };
    for (const [name, value] of Object.entries(fields)) await form.locator(`[name="${name}"]`).fill(value);
    await form.locator('[name="attachment"]').setInputFiles({
      name: 'test-resume.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\nMock résumé'),
    });

    const button = form.getByRole('button', { name: 'Send Enquiry' });
    await button.click();
    await form.locator('[data-state="error"]').waitFor();
    assert.equal(await form.locator('[name="name"]').inputValue(), fields.name);
    await button.click();
    await form.locator('[data-state="success"]').waitFor();
    assert.equal(await form.locator('[name="name"]').inputValue(), '');
    assert.equal(await form.locator('[name="enquiry_type"]').inputValue(), 'Job Enquiry');
    assert.equal(submissions.length, 2);
    assert.ok(submissions[0]);
    assert.equal(submissions[0], submissions[1]);
    console.log(`${engine}: career form upload and retry passed with mocked email delivery`);
  } finally {
    await browser.close();
  }
}

checkCareersSubmission().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
