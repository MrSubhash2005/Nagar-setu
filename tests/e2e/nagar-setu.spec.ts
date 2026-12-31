import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function solveChallengePrompt(promptText: string): string {
  const match = promptText.match(/(\d+)\s*\+\s*(\d+)/);
  if (!match) return '0';
  return String(Number(match[1]) + Number(match[2]));
}

test.describe('NAGAR SETU — Full Browser End-to-End Platform Verification', () => {
  test('Public website, bilingual switching, mobile responsiveness, and Footer-only Meet the Developer', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Connecting Citizens\./ })).toBeVisible();
    await expect(page.getByText('Ten Districts of Uttar Pradesh')).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/Final[- ]Year Project/i);

    // Capture Homepage Desktop (Light Lavender/Purple Theme) screenshot
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'homepage-desktop.png'), fullPage: false });

    // Switch to Night/Dark Theme, verify html.dark & capture Dark Mode screenshot
    await page.getByTestId('theme-switcher').click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'homepage-dark.png'), fullPage: false });
    await page.getByTestId('theme-switcher').click();
    await page.waitForTimeout(350);

    // Meet the Developer (Subhash Mourya) accessible via Footer button & About page (never in navbar)
    await expect(page.locator('header').getByText('Subhash Mourya')).toHaveCount(0);
    await expect(page.locator('footer').getByTestId('meet-developer-footer-btn')).toBeVisible();
    await page.locator('footer').getByTestId('meet-developer-footer-btn').click();
    await expect(page.getByText(/Subhash Mourya/).first()).toBeVisible();
    await page.goto('/about');
    await expect(page.getByText(/Subhash Mourya/).first()).toBeVisible();

    // Contact page public helplines & UP links
    await page.goto('/contact');
    await expect(page.getByText(/112/).first()).toBeVisible();
    await expect(page.getByText(/jansunwai\.up\.nic\.in/i).first()).toBeVisible();
    await page.goto('/');

    // Language switch to Hindi and verify full UI updates
    await page.getByTestId('language-switcher').click();
    await expect(page.getByText('उत्तर प्रदेश के 10 प्रमुख जिले')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'homepage-hindi.png'), fullPage: false });

    // Switch back to English
    await page.getByTestId('language-switcher').click();
    await expect(page.getByText('Ten Districts of Uttar Pradesh')).toBeVisible();

    // Know Your City (Real Tourism Photos + Administrative Officials + MPs/MLAs) & Districts
    await page.goto('/know-your-city');
    await expect(page.getByText(/Taj Mahal|Bara Imambara|Gorakhnath|Kashi/i).first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'know-your-city.png'), fullPage: false });

    await page.goto('/districts');
    await expect(page.getByText('Gorakhpur').first()).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'districts-selection.png'), fullPage: false });

    // Mobile 360px responsiveness check
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/');
    await expect(page.getByRole('link', { name: /NAGAR SETU Logo/i }).first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'homepage-mobile-360px.png'), fullPage: false });
  });

  test('Complete 20-step workflow: Admin -> Invite -> Authority -> Citizen -> Complaint -> Evidence -> Feedback -> Persistence', async ({
    browser,
    request,
  }) => {
    // Load one-time bootstrap Super Admin credentials created during setup:admin
    const credPath = path.resolve(process.cwd(), 'scripts/setup-admin/.bootstrap-credentials.txt');
    const fallbackCredPath = path.resolve(process.cwd(), 'apps/api/scripts/setup-admin/.bootstrap-credentials.txt');
    const credContent = fs.readFileSync(fs.existsSync(credPath) ? credPath : fallbackCredPath, 'utf8');
    const adminEmail = credContent.match(/Email\s*:\s*(\S+)/)?.[1] || '';
    const adminPass = credContent.match(/Password\s*:\s*(\S+)/)?.[1] || '';
    expect(adminEmail).toBeTruthy();
    expect(adminPass).toBeTruthy();

    // 1. Admin logs in via /admin/login
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    await adminPage.goto('/admin/login');
    await adminPage.locator('span.font-mono').first().waitFor({ state: 'visible', timeout: 10000 });
    await adminPage.locator('input[type="text"]').first().fill(adminEmail);
    await adminPage.locator('input[type="password"]').fill(adminPass);
    const adminPrompt = await adminPage.locator('span.font-mono').first().innerText();
    await adminPage.getByLabel('CAPTCHA answer').fill(solveChallengePrompt(adminPrompt));
    await adminPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(adminPage).toHaveURL(/\/admin\/dashboard/);
    await expect(adminPage.getByText('Super Admin Control Centre')).toBeVisible();
    await expect(adminPage.getByText('ONLINE (FastAPI)')).toBeVisible({ timeout: 10000 });
    await expect(adminPage.getByText(/Confirmation message has been sent to your email \(after a safe domain service activation — Resend\)/).first()).toBeVisible();

    // Verify backend health (PostgreSQL/Supabase + FastAPI AI + storage + deferred email notice mode)
    const healthCheck = await request.get('http://127.0.0.1:4000/api/health');
    expect(healthCheck.status()).toBe(200);
    const healthJson = await healthCheck.json();
    expect(healthJson.data.databaseConnected).toBe(true);
    expect(healthJson.data.ai.online).toBe(true);
    expect(healthJson.data.integrations.email.mode).toBe('in-app-notice-pending-resend-domain');

    await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-dashboard.png'), fullPage: false });

    // 2. Admin creates one-time Authority invitation for Gorakhpur PWD
    const uniqueSuffix = Date.now();
    const authEmail = `e2e_officer_${uniqueSuffix}@up.example.gov.in`;
    await adminPage.getByRole('button', { name: /Invitations & Officers/i }).click();
    // Ensure Gorakhpur + PWD selected (or choose first district/PWD)
    const selectEls = adminPage.locator('form select');
    await expect(selectEls.nth(0).locator('option', { hasText: 'Gorakhpur' })).toBeAttached({ timeout: 10000 });
    const gkpOpt = await selectEls.nth(0).locator('option', { hasText: 'Gorakhpur' }).getAttribute('value');
    if (gkpOpt) await selectEls.nth(0).selectOption(gkpOpt);
    await expect(selectEls.nth(1).locator('option', { hasText: 'Public Works' })).toBeAttached({ timeout: 10000 });
    const pwdOpt = await selectEls.nth(1).locator('option', { hasText: 'Public Works' }).getAttribute('value');
    if (pwdOpt) await selectEls.nth(1).selectOption(pwdOpt);
    await adminPage.getByPlaceholder('Official intended email').fill(authEmail);
    await adminPage.getByRole('button', { name: 'Generate Single-Use Invite Link' }).click();
    await expect(adminPage.getByText('Single-Use Invitation Link Generated:')).toBeVisible();
    const inviteUrl = await adminPage.locator('.font-mono.break-all').innerText();
    const inviteToken = new URL(inviteUrl).searchParams.get('token');
    expect(inviteToken).toBeTruthy();

    // 3. Authority opens one-time invite link & submits registration
    const authCtx = await browser.newContext();
    const authPage = await authCtx.newPage();
    await authPage.goto(`/authority/accept-invite?token=${inviteToken}`);
    await expect(authPage.getByText('Authority Onboarding')).toBeVisible();
    await authPage.getByPlaceholder(authEmail).fill(authEmail);
    const authInputs = authPage.locator('form input');
    await authInputs.nth(1).fill('Er. E2E Officer');
    await authInputs.nth(2).fill(`945${String(uniqueSuffix).slice(-7)}`);
    await authInputs.nth(3).fill('Executive Engineer');
    await authInputs.nth(4).fill(`GKP-PWD-${uniqueSuffix}`);
    await authInputs.nth(5).fill('PWD Office, Gorakhpur');
    await authInputs.nth(6).fill('AuthPass123!');
    await authPage.getByRole('button', { name: 'Submit Authority Verification' }).click();
    await expect(authPage.getByText('Registration Recorded')).toBeVisible();

    // 4. Admin approves pending Authority registration
    await adminPage.reload();
    await adminPage.getByRole('button', { name: /Invitations & Officers/i }).click();
    await adminPage.getByRole('button', { name: 'Approve' }).first().click();
    await expect(adminPage.getByText('Authority Approved')).toBeVisible();

    // 5. Citizen registers, verifies email, logs in
    const citEmail = `e2e_citizen_${uniqueSuffix}@example.com`;
    const citCtx = await browser.newContext();
    const citPage = await citCtx.newPage();
    await citPage.goto('/register');
    await citPage.locator('span.font-mono').first().waitFor({ state: 'visible', timeout: 10000 });
    const regInputs = citPage.locator('form input');
    await regInputs.nth(0).fill('E2E Citizen');
    await regInputs.nth(1).fill(`987${String(uniqueSuffix).slice(-7)}`);
    await regInputs.nth(2).fill(citEmail);
    await regInputs.nth(3).fill('CitPass123!');
    await regInputs.nth(4).fill('CitPass123!');
    const regPrompt = await citPage.locator('span.font-mono').first().innerText();
    await citPage.getByLabel('CAPTCHA answer').fill(solveChallengePrompt(regPrompt));
    await citPage.getByRole('button', { name: 'Create Citizen Account' }).click();
    await expect(citPage.getByText(/Confirmation message has been sent to your email \(after a safe domain service activation — Resend\)/).first()).toBeVisible();
    await expect(citPage.getByText('Verify Email Now')).toBeVisible();
    await citPage.getByRole('button', { name: 'Verify Email Now' }).click();
    await expect(citPage.getByText('Email ownership verified successfully')).toBeVisible();

    // Citizen logs in
    await citPage.goto('/login');
    await citPage.locator('span.font-mono').first().waitFor({ state: 'visible', timeout: 10000 });
    await citPage.locator('input[type="text"]').first().fill(citEmail);
    await citPage.locator('input[type="password"]').fill('CitPass123!');
    const citLoginPrompt = await citPage.locator('span.font-mono').first().innerText();
    await citPage.getByLabel('CAPTCHA answer').fill(solveChallengePrompt(citLoginPrompt));
    await citPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(citPage).toHaveURL(/\/citizen\/dashboard/);

    // 6. Citizen raises a Rural Road Damage complaint in Gorakhpur (routed to GKP PWD) with PNG attachment
    await citPage.getByRole('button', { name: 'Raise Complaint' }).first().click();
    const raiseSelects = citPage.locator('form select');
    await expect(raiseSelects.nth(0).locator('option', { hasText: 'Gorakhpur' })).toBeAttached({ timeout: 10000 });
    const citGkpOpt = await raiseSelects.nth(0).locator('option', { hasText: 'Gorakhpur' }).getAttribute('value');
    if (citGkpOpt) await raiseSelects.nth(0).selectOption(citGkpOpt);
    await citPage.getByRole('button', { name: /Rural/i }).click();
    await citPage.getByPlaceholder('Gram Panchayat / Village').fill('Khorabar Block Village E2E');
    const catSelect = citPage.locator('form select').filter({ hasText: 'Road Damage & Potholes' });
    await expect(catSelect.locator('option', { hasText: 'Road Damage & Potholes' })).toBeAttached({ timeout: 10000 });
    const roadCatOpt = await catSelect.locator('option', { hasText: 'Road Damage & Potholes' }).getAttribute('value');
    if (roadCatOpt) await catSelect.selectOption(roadCatOpt);
    await citPage.getByPlaceholder('Brief summary title of the problem').fill('E2E Rural Road Culvert Collapse');
    await citPage
      .getByPlaceholder(/Describe the issue clearly/)
      .fill('Major road culvert damaged near Khorabar village connecting road causing unsafe commute.');
    await citPage.getByPlaceholder('Street, landmark, pin code').fill('Khorabar Main Road, Gorakhpur');

    // Attach valid PNG bytes
    const tmpPng = path.join(SCREENSHOT_DIR, 'temp-test-upload.png');
    fs.writeFileSync(tmpPng, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]));
    await citPage.locator('input[type="file"][accept*="image"]').setInputFiles(tmpPng);
    await citPage.getByRole('button', { name: 'Submit Complaint Permanently' }).click();

    await expect(citPage.getByText(/NS-GKP-\d{4}-\d{6}/).first()).toBeVisible();
    await expect(citPage.getByText(/Confirmation message has been sent to your email \(after a safe domain service activation — Resend\)/).first()).toBeVisible();
    const complaintNumber = (
      await citPage.locator('.font-mono.text-sm.font-extrabold', { hasText: /NS-GKP-/ }).first().innerText()
    ).trim();
    fs.unlinkSync(tmpPng);
    await citPage.getByRole('button', { name: 'Overview' }).click();
    await citPage.waitForTimeout(250);
    await citPage.evaluate(() => window.scrollTo(0, 0));
    await expect(citPage.getByText(complaintNumber).first()).toBeVisible();
    await citPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'citizen-dashboard.png'), fullPage: false });

    // 7. Authority logs in via dedicated /authority/login page, opens complaint, updates to RESOLVED
    await authPage.goto('/authority/login');
    await expect(authPage.getByRole('heading', { name: 'Authority Portal Login' })).toBeVisible();
    await authPage.locator('span.font-mono').first().waitFor({ state: 'visible', timeout: 10000 });
    await authPage.locator('input[type="text"]').first().fill(authEmail);
    await authPage.locator('input[type="password"]').fill('AuthPass123!');
    const authPrompt = await authPage.locator('span.font-mono').first().innerText();
    await authPage.getByLabel('CAPTCHA answer').fill(solveChallengePrompt(authPrompt));
    await authPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(authPage).toHaveURL(/\/authority\/dashboard/);
    await expect(authPage.getByText(/Confirmation message has been sent to your email \(after a safe domain service activation — Resend\)/).first()).toBeVisible();
    await authPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'authority-dashboard.png'), fullPage: false });

    await authPage.getByRole('button', { name: /Complaints Queue/i }).click();
    await authPage.getByText(complaintNumber).first().click();
    await authPage.locator('form select').first().selectOption('RESOLVED');
    await authPage.getByPlaceholder(/Official remarks/).fill('Culvert concrete repair completed and tested.');
    await authPage.getByRole('button', { name: 'Save Official Update' }).click();
    await expect(authPage.getByText('Status Updated')).toBeVisible();

    // 8. Citizen reloads, views RESOLVED timeline, and submits feedback
    await citPage.reload();
    await citPage.getByRole('button', { name: /My Complaints/i }).click();
    await citPage.getByText(complaintNumber).first().click();
    await expect(citPage.getByText('Submit Resolution Feedback')).toBeVisible();
    await citPage.getByPlaceholder(/Write your feedback/).fill('Verified repair completed satisfactorily.');
    await citPage.getByRole('button', { name: 'Submit Feedback & Close' }).click();
    await expect(citPage.getByText('Feedback Saved')).toBeVisible();

    // Capture AI assistant screenshot (test quick-reply chips + Hindi road classification)
    await citPage.getByRole('button', { name: /NAGAR SAHAYAK AI/i }).click();
    await expect(citPage.getByRole('button', { name: 'Explain complaint statuses' })).toBeVisible();
    await citPage.getByPlaceholder(/Ask a question/).fill('मुख्य सड़क पर गड्ढे हैं');
    await citPage.locator('form button[type="submit"]').click();
    await expect(citPage.getByText(/ROAD_DAMAGE/).first()).toBeVisible({ timeout: 10000 });
    await citPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'ai-assistant.png'), fullPage: false });

    // 9. Public Track rejects predictable ID alone (401); authenticated citizen session tracks safely (200 CLOSED)
    const anonTrackResp = await request.get(`http://127.0.0.1:4000/api/complaints/track/${complaintNumber}`);
    expect(anonTrackResp.status()).toBe(401);

    await citPage.goto(`/track?id=${complaintNumber}`);
    await expect(citPage.getByText(complaintNumber)).toBeVisible();
    await citPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'track-complaint.png'), fullPage: false });
    const authTrackResp = await citPage.request.get(`http://127.0.0.1:4000/api/complaints/track/${complaintNumber}`);
    expect(authTrackResp.status()).toBe(200);
    const trackJson = await authTrackResp.json();
    expect(trackJson.data.status).toBe('CLOSED');

    // 10. Verify Authority Access Request -> Admin Authority Verification Tab -> Single-Use Activation Link -> Login
    const reqCtx = await browser.newContext();
    const reqPage = await reqCtx.newPage();
    const verifEmail = `e2e_verif_${uniqueSuffix}@up.example.gov.in`;
    await reqPage.goto('/authority/request-access');
    await expect(reqPage.getByText('Authority Access Verification Request')).toBeVisible();
    const reqInputs = reqPage.locator('form input');
    await reqInputs.nth(0).fill('Er. Request Access Officer');
    await reqInputs.nth(1).fill(verifEmail);
    await reqInputs.nth(2).fill(`946${String(uniqueSuffix).slice(-7)}`);
    await reqInputs.nth(3).fill('Divisional Engineer');
    await reqInputs.nth(4).fill(`REQ-GKP-${uniqueSuffix}`);
    const reqCaptchaPrompt = await reqPage.locator('span.font-mono').first().innerText();
    await reqPage.getByLabel('CAPTCHA answer').fill(solveChallengePrompt(reqCaptchaPrompt));
    await reqPage.getByRole('button', { name: 'Submit Authority Verification Request' }).click();
    await expect(reqPage.getByText(/Verification Request Recorded/)).toBeVisible();
    await expect(reqPage.getByText(/Confirmation message has been sent to your email \(after a safe domain service activation — Resend\)/).first()).toBeVisible();

    await adminPage.reload();
    await adminPage.getByRole('button', { name: 'Authority Verification' }).click();
    await expect(adminPage.getByText(verifEmail)).toBeVisible({ timeout: 10000 });
    await adminPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-verification.png'), fullPage: false });
    await adminPage.getByRole('button', { name: /Approve & (Send|Issue) Activation Link/i }).first().click();
    const activationLink = (await adminPage.locator('.font-mono.break-all').first().innerText()).trim();
    const actToken = new URL(activationLink).searchParams.get('token');
    expect(actToken).toBeTruthy();

    await reqPage.goto(`/authority/activate?token=${actToken}`);
    await expect(reqPage.getByText('Authority Account Activation')).toBeVisible();
    const actInputs = reqPage.locator('form input');
    await actInputs.nth(0).fill(verifEmail);
    await actInputs.nth(1).fill('ActivatePass123!');
    await actInputs.nth(2).fill('ActivatePass123!');
    await reqPage.getByRole('button', { name: /Set Password & Activate Account/i }).click();
    await expect(reqPage.getByText(/Authority Account Activated Successfully/i)).toBeVisible();

    // Activated official logs in immediately on dedicated /authority/login page
    await reqPage.getByRole('link', { name: /Proceed to Authority Login/i }).click();
    await expect(reqPage).toHaveURL(/\/authority\/login/);
    await reqPage.locator('span.font-mono').first().waitFor({ state: 'visible', timeout: 10000 });
    await reqPage.locator('input[type="text"]').first().fill(verifEmail);
    await reqPage.locator('input[type="password"]').fill('ActivatePass123!');
    const reqLoginPrompt = await reqPage.locator('span.font-mono').first().innerText();
    await reqPage.getByLabel('CAPTCHA answer').fill(solveChallengePrompt(reqLoginPrompt));
    await reqPage.getByRole('button', { name: 'Sign In' }).click();
    await expect(reqPage).toHaveURL(/\/authority\/dashboard/);
    await reqCtx.close();

    await adminCtx.close();
    await authCtx.close();
    await citCtx.close();
  });
});
