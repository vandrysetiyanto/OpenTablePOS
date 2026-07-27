import { test, expect } from '@playwright/test';
import { setupTest, waitForRender } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await setupTest(page);
});

test('navigasi ke tab menu', async ({ page }) => {
  await page.locator('#nav-btn-menu').click();
  await waitForRender(page);

  await expect(page.getByText('Daftar Menu')).toBeVisible();
  await expect(page.getByText('Ayam Bakar Madu')).toBeVisible();
  await expect(page.getByText('Rp 28.000')).toBeVisible();
});

test('navigasi ke tab riwayat (kosong)', async ({ page }) => {
  await page.locator('#nav-btn-history').click();
  await waitForRender(page);

  await expect(page.getByText('Omset Terfilter')).toBeVisible();
  await expect(page.getByText('Tidak ada riwayat transaksi')).toBeVisible();
});

test('navigasi ke pengaturan', async ({ page }) => {
  await page.locator('#nav-btn-settings').click();
  await waitForRender(page);

  await expect(page.getByText('Pengaturan Toko')).toBeVisible();
  await expect(page.getByText('Identitas Struk')).toBeVisible();
  await expect(page.getByText('Mode Gelap')).toBeVisible();
});

test('riwayat menampilkan transaksi setelah checkout', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.locator('button:has-text("Nasi Goreng Special")').first().click();
  await waitForRender(page);
  await page.locator('[onclick*="openPayment"]').first().click();
  await waitForRender(page);

  await page.locator('button:has-text("QRIS")').click();
  await waitForRender(page);
  await page.locator('[onclick*="completeCheckout"]').first().click();
  await waitForRender(page);

  await page.locator('#nav-btn-history').click();
  await waitForRender(page);

  await expect(page.getByText('Nasi Goreng Special').first()).toBeVisible();
});

test('mengganti nama toko di pengaturan (mode owner)', async ({ page }) => {
  await page.locator('#btn-owner-toggle').click();
  await waitForRender(page);
  await page.fill('#pin-input', '1234');
  await page.locator('#pin-modal button:has-text("Masuk")').click();
  await waitForRender(page);

  // Close change PIN modal if it appears
  if (await page.locator('#change-pin-modal:not(.hidden)').isVisible()) {
    await page.locator('#change-pin-modal button:has-text("Batal")').click();
    await waitForRender(page);
  }

  await page.locator('#nav-btn-settings').click();
  await waitForRender(page);

  await page.fill('#setting-store-name', 'Warung Kita');
  await page.locator('button:has-text("Simpan Pengaturan")').click();
  await waitForRender(page);

  await page.locator('#nav-btn-tables').click();
  await waitForRender(page);

  await expect(page.locator('#header-store-name')).toContainText('Warung Kita');
});

test('toggle dark mode', async ({ page }) => {
  await page.locator('#nav-btn-settings').click();
  await waitForRender(page);

  const modeBefore = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  await page.locator('[onclick*="toggleDarkMode"]').click();
  await waitForRender(page);

  const modeAfter = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  expect(modeAfter).toBe(!modeBefore);
});
