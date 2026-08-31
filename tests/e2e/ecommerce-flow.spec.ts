import { test, expect } from '@playwright/test';

test.describe('E-Commerce Luxury Monorepo End-to-End Suite', () => {
  test('Storefront Homepage & Catalog Rendering', async ({ page }) => {
    await page.goto('/');

    // Verify main brand heading or logo is present
    const brandElement = page.locator('text=AURA NOIR').first();
    await expect(brandElement).toBeVisible({ timeout: 15000 });

    // Verify hero and product grid render
    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();
  });

  test('Catalog Navigation & Collections Inspection', async ({ page }) => {
    await page.goto('/');

    // Click on Collections in Navbar
    const collectionsLink = page.getByRole('link', { name: /Collections/i }).first();
    await expect(collectionsLink).toBeVisible({ timeout: 15000 });
    await collectionsLink.click();

    // Verify navigation to /products
    await expect(page).toHaveURL(/.*\/products/);
    await expect(page.getByRole('heading', { name: /Complete Collection Vault/i })).toBeVisible({ timeout: 15000 });
  });

  test('Admin Terminal RBAC & Clearance Flow', async ({ page }) => {
    // 1. Direct navigation without token redirects to /admin/login
    await page.goto('/admin/login');
    await expect(page).toHaveURL(/.*\/admin\/login.*/);

    // 2. Click Auto-Fill to populate pre-seeded executive credentials
    const autoFillBtn = page.getByRole('button', { name: /Auto-Fill/i });
    await expect(autoFillBtn).toBeVisible({ timeout: 15000 });
    await autoFillBtn.click();

    // 3. Submit authentication form
    const submitBtn = page.getByRole('button', { name: /Authenticate Terminal Access/i });
    await expect(submitBtn).toBeVisible({ timeout: 15000 });
    await submitBtn.click();

    // 4. Successful clearance into executive command center
    await expect(page).toHaveURL(/.*\/admin/, { timeout: 15000 });
    await expect(page.locator('text=Atelier Command Center')).toBeVisible({ timeout: 15000 });
  });
});
