// e2e/training.spec.ts
import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  const email = process.env.TEST_USER_EMAIL
  const password = process.env.TEST_USER_PASSWORD
  if (!email || !password) throw new Error('TEST_USER_EMAIL and TEST_USER_PASSWORD env vars are required')
  // 以测试账号登录（需要在 Supabase 中预先创建）
  await page.goto('/login')
  await page.fill('[name="email"]', email)
  await page.fill('[name="password"]', password)
  await page.click('[type="submit"]')
  await expect(page).toHaveURL('/scenarios', { timeout: 10000 })
})

test('can navigate to a level and see AI first message', async ({ page }) => {
  await page.click('text=升学复试')
  await expect(page).toHaveURL(/\/scenarios\/\d+/)

  const firstLevel = page.locator('a[href*="/train/"]').first()
  await firstLevel.click()
  await expect(page).toHaveURL(/\/train\/\d+/)

  // 等待 AI 第一条消息出现
  await expect(page.locator('text=面试官')).toBeVisible({ timeout: 15000 })
})
