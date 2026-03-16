// src/lib/auth/__tests__/actions.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockSignUp = vi.fn()
const mockSignIn = vi.fn()
const mockSignOut = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    auth: {
      signUp: mockSignUp,
      signInWithPassword: mockSignIn,
      signOut: mockSignOut,
    },
  })),
}))

vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

describe('auth actions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('signUp returns error when passwords do not match', async () => {
    const { signUp } = await import('../actions')
    const formData = new FormData()
    formData.set('email', 'test@example.com')
    formData.set('password', 'pass1')
    formData.set('confirmPassword', 'pass2')
    const result = await signUp(formData)
    expect(result).toEqual({ error: '两次密码不一致' })
    expect(mockSignUp).not.toHaveBeenCalled()
  })

  it('signUp calls supabase.auth.signUp with correct params', async () => {
    mockSignUp.mockResolvedValue({ error: null })
    const { signUp } = await import('../actions')
    const formData = new FormData()
    formData.set('email', 'test@example.com')
    formData.set('password', 'password123')
    formData.set('confirmPassword', 'password123')
    await signUp(formData)
    expect(mockSignUp).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password123',
    })
  })

  it('signIn returns error on failure', async () => {
    mockSignIn.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    const { signIn } = await import('../actions')
    const formData = new FormData()
    formData.set('email', 'test@example.com')
    formData.set('password', 'wrongpass')
    const result = await signIn(formData)
    expect(result).toEqual({ error: '邮箱或密码错误' })
  })
})
