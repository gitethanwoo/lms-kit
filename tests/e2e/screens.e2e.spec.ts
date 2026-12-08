import { expect, test } from '@playwright/test'

import { extraRoutes, screens } from '../../src/lms/screens'

const base = 'http://localhost:3000'

test.describe('Screens', () => {
  for (const screen of screens) {
    test(`${screen.number} ${screen.title}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      const response = await page.goto(`${base}${screen.href}`)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(errors).toEqual([])
    })
  }

  for (const route of [...extraRoutes, '/screens']) {
    test(`renders ${route}`, async ({ page }) => {
      const response = await page.goto(`${base}${route}`)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    })
  }
})
