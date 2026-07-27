import { test, expect } from '@playwright/test';
import { setupTest, expectNoModal } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await setupTest(page);
});

test('menampilkan judul toko default', async ({ page }) => {
  const header = page.locator('#header-store-name');
  await expect(header).toContainText('Kopi & Resto Senja');
});

test('menampilkan badge mode kasir', async ({ page }) => {
  const badge = page.locator('#header-mode-badge');
  await expect(badge).toContainText('Mode Kasir');
});

test('tombol navigasi tersedia', async ({ page }) => {
  await expect(page.locator('#nav-btn-tables')).toBeVisible();
  await expect(page.locator('#nav-btn-menu')).toBeVisible();
  await expect(page.locator('#nav-btn-history')).toBeVisible();
  await expect(page.locator('#nav-btn-settings')).toBeVisible();
});

test('menampilkan meja default', async ({ page }) => {
  for (const name of ['Meja 1', 'Meja 2', 'Meja 3', 'Meja VIP', 'Rooftop A', 'Rooftop B']) {
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
  }
});

test('tombol Bungkus (takeaway) tersedia', async ({ page }) => {
  const btn = page.locator('button:has-text("Bungkus")');
  await expect(btn).toBeVisible();
});

test('tidak ada modal yang terbuka saat startup', async ({ page }) => {
  await expectNoModal(page);
});

test('tombol Mode Owner tersedia', async ({ page }) => {
  const btn = page.locator('#btn-owner-toggle');
  await expect(btn).toContainText('Mode Owner');
});
