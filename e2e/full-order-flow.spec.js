import { test, expect } from '@playwright/test';
import { setupTest, waitForRender } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await setupTest(page);
});

test('membuka detail meja kosong dan membuat grup baru', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);

  await expect(page.getByText('Buka Grup Baru')).toBeVisible();
  await expect(page.getByText('Meja kosong')).toBeVisible();

  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await expect(page.locator('#ordered-items-section')).toBeVisible();
});

test('menambahkan item ke sesi baru', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.locator('button:has-text("Nasi Goreng Special")').first().click();
  await waitForRender(page);

  await expect(page.locator('#toast-text')).toContainText('Nasi Goreng Special');
  await expect(page.getByText('Item Dipesan (1)')).toBeVisible();
});

test('menambahkan dua item dan melihat subtotal', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.locator('button:has-text("Nasi Goreng Special")').first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Ayam Bakar Madu")').first().click();
  await waitForRender(page);

  await expect(page.getByText('Item Dipesan (2)')).toBeVisible();
  await expect(page.getByText('Rp 53.000')).toBeVisible();
});

test('search menu memfilter grid', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  const searchInput = page.locator('#menu-search-input');
  await searchInput.fill('Teh');
  await page.waitForTimeout(300);

  await expect(page.locator('button:has-text("Es Teh Manis")').first()).toBeVisible();
});

test('kategori filter menu', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.evaluate(() => window.selectCategoryFilter('Minuman'));
  await waitForRender(page);

  // Minuman items visible, Makanan items hidden
  await expect(page.getByText('Es Teh Manis').first()).toBeVisible();
  await expect(page.locator('#menu-grid button:has-text("Nasi Goreng Special")')).toHaveCount(0);
});

test('mengubah qty item', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.locator('button:has-text("Nasi Goreng Special")').first().click();
  await waitForRender(page);

  const plusBtn = page.locator('#ordered-items-section button:has-text("+")');
  await plusBtn.click();
  await waitForRender(page);

  await expect(page.getByText('Item Dipesan (1)')).toBeVisible();
});

test('membuka dan menutup tiket dapur', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.locator('button:has-text("Nasi Goreng Special")').first().click();
  await waitForRender(page);

  const ticketBtn = page.locator('[onclick*="openKitchenModal"]').first();
  await expect(ticketBtn).not.toBeDisabled();
  await ticketBtn.click();
  await waitForRender(page);

  await expect(page.locator('#kitchen-modal:not(.hidden)')).toBeVisible();
  await expect(page.getByText('TIKET DAPUR')).toBeVisible();

  await page.locator('#kitchen-modal [onclick*="closeKitchenModal"]').click();
  await waitForRender(page);

  await expect(page.locator('#kitchen-modal')).not.toBeVisible();
});
