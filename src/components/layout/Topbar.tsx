// src/components/layout/Topbar.tsx
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { signOut } from '@/lib/auth/actions'

export async function Topbar() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <nav className="flex justify-between items-center px-16 py-5 border-b border-gray-100">
      <Link href="/" className="text-[15px] font-semibold tracking-tight">
        社恐训练器
      </Link>
      <div className="flex gap-8 items-center text-sm text-gray-500">
        {user ? (
          <>
            <Link href="/scenarios" className="hover:text-black transition-colors">训练</Link>
            <Link href="/profile" className="hover:text-black transition-colors">个人中心</Link>
            <form action={signOut}>
              <button type="submit" className="hover:text-black transition-colors">退出</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login" className="hover:text-black transition-colors">登录</Link>
            <Link href="/register" className="bg-black text-white px-4 py-2 rounded-lg text-sm font-medium">
              免费开始
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}
