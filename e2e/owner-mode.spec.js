import { test, expect } from '@playwright/test';
import { setupTest, waitForRender } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await setupTest(page);
});

test('tombol owner memunculkan modal PIN', async ({ page }) => {
  await page.locator('#btn-owner-toggle').click();
  await waitForRender(page);

  await expect(page.locator('#pin-modal:not(.hidden)')).toBeVisible();
  await expect(page.getByText('Masukkan PIN Owner')).toBeVisible();
});

test('PIN salah menampilkan error di toast', async ({ page }) => {
  await page.locator('#btn-owner-toggle').click();
  await waitForRender(page);

  await page.fill('#pin-input', '0000');
  await page.locator('#pin-modal button:has-text("Masuk")').click();
  await waitForRender(page);

  await expect(page.locator('#toast-text')).toContainText('PIN Salah');
});

test('PIN benar masuk ke mode owner', async ({ page }) => {
  await page.locator('#btn-owner-toggle').click();
  await waitForRender(page);

  await page.fill('#pin-input', '1234');
  await page.locator('#pin-modal button:has-text("Masuk")').click();
  await waitForRender(page);

  // Change PIN modal appears because default PIN is detected — close it
  if (await page.locator('#change-pin-modal:not(.hidden)').isVisible()) {
    await page.locator('#change-pin-modal button:has-text("Batal")').click();
    await waitForRender(page);
  }

  await expect(page.locator('#header-mode-badge')).toContainText('Mode Owner');
  await expect(page.locator('#owner-toggle-text')).toContainText('Keluar Owner');
});

test('mode owner bisa keluar kembali ke kasir', async ({ page }) => {
  await page.locator('#btn-owner-toggle').click();
  await waitForRender(page);
  await page.fill('#pin-input', '1234');
  await page.locator('#pin-modal button:has-text("Masuk")').click();
  await waitForRender(page);

  // Close change PIN modal if it appears (default PIN warning)
  if (await page.locator('#change-pin-modal:not(.hidden)').isVisible()) {
    await page.locator('#change-pin-modal button:has-text("Batal")').click();
    await waitForRender(page);
  }

  await page.locator('#btn-owner-toggle').click();
  await waitForRender(page);

  await expect(page.locator('#header-mode-badge')).toContainText('Mode Kasir');
  await expect(page.locator('#owner-toggle-text')).toContainText('Mode Owner');
});

test('PIN default memicu modal ganti PIN', async ({ page }) => {
  await page.locator('#btn-owner-toggle').click();
  await waitForRender(page);

  await page.fill('#pin-input', '1234');
  await page.locator('#pin-modal button:has-text("Masuk")').click();
  await waitForRender(page);

  await expect(page.locator('#change-pin-modal:not(.hidden)')).toBeVisible();
  await expect(page.getByText('Ubah PIN Owner')).toBeVisible();
});
