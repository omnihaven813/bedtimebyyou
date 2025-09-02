import { test, expect } from '@playwright/test';

test.skip(true, "Enable once a test login route exists, e.g. /login-as?email=test@...");
test('Happy path — story with narration shows audio', async ({ page }) => {
  await page.goto('/login-as?email=sub+active@bedtimebyyou.com');
  await page.getByText('Create Story').click();
  await page.getByRole('textbox', { name: /Child Name/i }).fill('Adley');
  await page.getByText(/Enable Premium Narration/i).click();
  await page.getByText('Generate').click();
  await page.getByTestId('story-ready').waitFor({ timeout: 120000 });
  await expect(page.locator('audio')).toBeVisible();
});