// src/components/auth/AuthForm.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'

type AuthFormProps = {
  mode: 'login' | 'register'
  action: (formData: FormData) => Promise<{ error: string } | void>
}

export function AuthForm({ mode, action }: AuthFormProps) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    const result = await action(formData)
    if (result?.error) {
      setError(result.error)
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <div className="text-2xl font-bold tracking-tight mb-1">
          {mode === 'login' ? '欢迎回来' : '创建账号'}
        </div>
        <p className="text-sm text-gray-400">
          {mode === 'login' ? '登录后保存你的训练进度' : '免费注册，开始训练'}
        </p>
      </div>

      {error && (
        <div className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      <input
        name="email"
        type="email"
        placeholder="邮箱"
        required
        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-black transition-colors"
      />
      <input
        name="password"
        type="password"
        placeholder="密码"
        required
        minLength={6}
        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-black transition-colors"
      />
      {mode === 'register' && (
        <input
          name="confirmPassword"
          type="password"
          placeholder="确认密码"
          required
          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-black transition-colors"
        />
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-black text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-opacity"
      >
        {loading ? '处理中...' : mode === 'login' ? '登录' : '注册'}
      </button>

      <p className="text-center text-sm text-gray-400">
        {mode === 'login' ? (
          <>还没有账号？<Link href="/register" className="text-black underline">注册</Link></>
        ) : (
          <>已有账号？<Link href="/login" className="text-black underline">登录</Link></>
        )}
      </p>
    </form>
  )
}
