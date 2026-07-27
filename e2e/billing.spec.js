import { test, expect } from '@playwright/test';
import { setupTest, waitForRender } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await setupTest(page);
});

test('membuka billing dari sesi dengan item', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.locator('button:has-text("Nasi Goreng Special")').first().click();
  await waitForRender(page);

  await page.locator('[onclick*="openPayment"]').first().click();
  await waitForRender(page);

  await expect(page.getByText('Nasi Goreng Special').first()).toBeVisible();
  await expect(page.getByText('TOTAL AKHIR')).toBeVisible();
});

test('memilih metode pembayaran QRIS', async ({ page }) => {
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

  await expect(page.getByText('Pastikan dana')).toBeVisible();
});

test('menyelesaikan checkout dengan QRIS', async ({ page }) => {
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

  await expect(page.getByText('Status Meja')).toBeVisible();
});

test('menggunakan quick cash 50k untuk pembayaran tunai', async ({ page }) => {
  await page.getByText('Meja 1', { exact: true }).first().click();
  await waitForRender(page);
  await page.locator('button:has-text("Buka Grup Baru")').click();
  await waitForRender(page);

  await page.locator('button:has-text("Nasi Goreng Special")').first().click();
  await waitForRender(page);
  await page.locator('[onclick*="openPayment"]').first().click();
  await waitForRender(page);

  await page.locator('button:has-text("50k")').click();
  await waitForRender(page);

  await expect(page.getByText('Kembalian').first()).toBeVisible();
});
