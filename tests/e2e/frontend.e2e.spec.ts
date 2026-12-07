import { expect, test } from '@playwright/test'

test.describe('Frontend', () => {
  test('offers sign-in on the homepage', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveTitle(/Folio/)
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
  })
})
