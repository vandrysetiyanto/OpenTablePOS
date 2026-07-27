import { expect } from '@playwright/test';

export async function setupTest(page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => {
    const vp = document.getElementById('app-viewport');
    return vp && vp.children.length > 0;
  });
}

export async function waitForRender(page) {
  await page.waitForTimeout(150);
}

export async function expectNoModal(page) {
  await expect(page.locator('.fixed.inset-0.z-50:not(.hidden)')).toHaveCount(0);
}
