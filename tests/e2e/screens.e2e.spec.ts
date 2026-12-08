import { expect, test } from '@playwright/test'

import { extraRoutes, screenLink, screens } from '../../src/lms/screens'

/**
 * Opens every atlas screen the way the screen index does: through /demo, which
 * moves the demo to the screen's moment and signs in as the person who sees it.
 * Needs a seeded demo (`pnpm seed`) and LMS_DEMO_PASSWORD.
 *
 * Moments change shared data, so these run one at a time.
 */
const base = 'http://localhost:3000'

test.describe.configure({ mode: 'serial' })

test.describe('Screens', () => {
  for (const screen of screens) {
    test(`${screen.number} ${screen.title}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      const response = await page.goto(`${base}${screenLink(screen)}`)
      expect(response?.status()).toBe(200)
      expect(new URL(page.url()).pathname).not.toBe('/sign-in')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(errors).toEqual([])
    })
  }

  for (const route of extraRoutes) {
    test(`renders ${route.href} as ${route.as}`, async ({ page }) => {
      const response = await page.goto(`${base}${screenLink(route)}`)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    })
  }

  test('renders the screen index', async ({ page }) => {
    const response = await page.goto(`${base}/screens`)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('sends visitors to sign in', async ({ page }) => {
    await page.goto(`${base}${screenLink({ href: '/learning', as: 'visitor' })}`)
    await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Flearning/)
  })
})
