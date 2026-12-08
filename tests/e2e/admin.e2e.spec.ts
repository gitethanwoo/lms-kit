import { expect, test } from '@playwright/test'

test.describe('Admin auth', () => {
  test('sends signed-out visitors from the admin panel to the sign-in page', async ({
    request,
  }) => {
    const response = await request.get('http://localhost:3000/admin/login?redirect=%2Fadmin', {
      maxRedirects: 0,
    })
    expect(response.status()).toBe(307)
    expect(response.headers().location).toContain('/sign-in?returnTo=%2Fadmin')
  })
})
