// src/app/(app)/scenarios/[scenarioId]/page.tsx
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getLevelsWithProgress } from '@/lib/data/scenarios'

export default async function LevelsPage({
  params,
}: {
  params: Promise<{ scenarioId: string }>
}) {
  const { scenarioId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()

  const { data: scenario } = await supabase
    .from('scenarios')
    .select('*')
    .eq('id', Number(scenarioId))
    .single()
  if (!scenario) notFound()

  const levels = await getLevelsWithProgress(Number(scenarioId), user.id)

  // 如果该用户没有任何进度，默认第一个关卡 available
  const hasAnyProgress = levels.some(l => l.progress !== null)
  const displayLevels = levels.map((level, i) => {
    if (level.progress) return level
    if (!hasAnyProgress && i === 0) return { ...level, progress: { status: 'available' as const, best_score: null, attempt_count: 0, user_id: user.id, level_id: level.id } }
    return level
  })

  return (
    <div className="px-16 py-14 max-w-2xl">
      <Link href="/scenarios" className="text-sm text-gray-400 hover:text-black mb-8 inline-block">
        ← 返回场景
      </Link>
      <h1 className="text-4xl font-bold tracking-tight mb-2">{scenario.name}</h1>
      <p className="text-gray-400 text-sm mb-10">{levels.length} 个关卡</p>

      <div className="space-y-2">
        {displayLevels.map((level, i) => {
          const status = level.progress?.status ?? 'locked'
          const isLocked = status === 'locked'
          const isCompleted = status === 'completed'

          return (
            <div key={level.id}>
              {isLocked ? (
                <div className="flex items-center gap-4 py-5 border-b border-gray-100 opacity-40">
                  <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-300 text-xs flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-400">{level.title}</p>
                    <p className="text-xs text-gray-300 mt-0.5">完成上一关后解锁</p>
                  </div>
                  <span className="text-gray-300 text-sm">—</span>
                </div>
              ) : (
                <Link
                  href={`/train/${level.id}`}
                  className="flex items-center gap-4 py-5 border-b border-gray-100 group hover:bg-gray-50 -mx-4 px-4 rounded-lg transition-colors"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 ${isCompleted ? 'bg-black text-white' : 'border-2 border-black text-black'}`}>
                    {isCompleted ? '✓' : '▶'}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{level.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {isCompleted ? `已完成 · 尝试 ${level.progress?.attempt_count} 次` : '待练习'}
                    </p>
                  </div>
                  {isCompleted && level.progress?.best_score != null && (
                    <span className="text-sm font-bold">{level.progress.best_score}</span>
                  )}
                </Link>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
