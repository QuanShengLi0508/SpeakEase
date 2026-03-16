// src/app/page.tsx
import Link from 'next/link'
import { Topbar } from '@/components/layout/Topbar'
import { createClient } from '@/lib/supabase/server'

const SCENE_BAR = [
  { name: '升学复试', count: '8 个关卡' },
  { name: '职场沟通', count: '10 个关卡' },
  { name: '公开演讲', count: '6 个关卡' },
  { name: '社交场景', count: '8 个关卡' },
  { name: '突发时刻', count: '5 个关卡' },
]

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1 flex flex-col">
        {/* Hero */}
        <section className="flex-1 flex flex-col items-center justify-center text-center px-8 py-24">
          <p className="text-xs text-gray-400 uppercase tracking-widest mb-6">
            AI 沟通训练工具
          </p>
          <h1 className="text-6xl font-bold tracking-[-2.5px] leading-[1.1] mb-5">
            开口，<br />从这里练起
          </h1>
          <p className="text-lg text-gray-500 leading-relaxed max-w-lg mb-9">
            用 AI 模拟真实对话场景，即时反馈，帮你在面试、演讲、社交中不再卡壳。
          </p>
          <div className="flex gap-3">
            <Link
              href={user ? '/scenarios' : '/register'}
              className="bg-black text-white px-7 py-3 rounded-lg text-[15px] font-medium"
            >
              免费开始训练
            </Link>
            <Link
              href="#scenes"
              className="border border-gray-200 text-black px-7 py-3 rounded-lg text-[15px] font-medium"
            >
              了解更多
            </Link>
          </div>
        </section>

        {/* Scene Bar */}
        <section id="scenes" className="border-t border-gray-100 grid grid-cols-5">
          {SCENE_BAR.map((scene, i) => (
            <div
              key={scene.name}
              className={`px-6 py-7 ${i < SCENE_BAR.length - 1 ? 'border-r border-gray-100' : ''}`}
            >
              <p className="text-sm font-semibold mb-1">{scene.name}</p>
              <p className="text-xs text-gray-400">{scene.count}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
