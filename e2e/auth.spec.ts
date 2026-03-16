// e2e/auth.spec.ts
import { test, expect } from '@playwright/test'

const TEST_EMAIL = `test-${Date.now()}@example.com`
const TEST_PASSWORD = 'test123456'

test('register and login flow', async ({ page }) => {
  // 注册
  await page.goto('/register')
  await page.fill('[name="email"]', TEST_EMAIL)
  await page.fill('[name="password"]', TEST_PASSWORD)
  await page.fill('[name="confirmPassword"]', TEST_PASSWORD)
  await page.click('[type="submit"]')
  await expect(page).toHaveURL('/scenarios', { timeout: 10000 })

  // 退出
  await page.click('button:has-text("退出")')
  await expect(page).toHaveURL('/')

  // 登录
  await page.goto('/login')
  await page.fill('[name="email"]', TEST_EMAIL)
  await page.fill('[name="password"]', TEST_PASSWORD)
  await page.click('[type="submit"]')
  await expect(page).toHaveURL('/scenarios', { timeout: 10000 })
})

test('redirect to login when accessing protected route', async ({ page }) => {
  await page.goto('/scenarios')
  await expect(page).toHaveURL('/login')
})
