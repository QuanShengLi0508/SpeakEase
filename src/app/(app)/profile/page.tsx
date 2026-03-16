// src/app/(app)/profile/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfileData } from '@/lib/data/profile'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { sessions, progressRows, scenarios } = await getProfileData(user.id)

  const totalSessions = sessions.length
  const completedLevels = progressRows.filter((p: any) => p.status === 'completed').length

  // 按场景统计进度
  const scenarioProgress = scenarios.map((scenario: any) => {
    const scenarioLevels = progressRows.filter(
      (p: any) => p.levels?.scenario_id === scenario.id
    )
    const completed = scenarioLevels.filter((p: any) => p.status === 'completed').length
    return { ...scenario, completed, total: scenarioLevels.length }
  }).filter((s: any) => s.total > 0)

  return (
    <div className="px-16 py-14 max-w-2xl">
      {/* 用户信息 */}
      <div className="flex items-center gap-4 mb-12">
        <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center text-xl font-bold">
          {user.email?.[0].toUpperCase()}
        </div>
        <div>
          <p className="text-base font-semibold">{user.email}</p>
          <p className="text-sm text-gray-400 mt-0.5">
            累计训练 {totalSessions} 次 · 完成 {completedLevels} 个关卡
          </p>
        </div>
      </div>

      {/* 场景进度 */}
      {scenarioProgress.length > 0 && (
        <div className="mb-12">
          <h2 className="text-sm font-semibold mb-5">场景进度</h2>
          <div className="space-y-4">
            {scenarioProgress.map((scenario: any) => (
              <div key={scenario.id} className="flex items-center gap-4">
                <span className="text-sm text-gray-500 w-20 flex-shrink-0">{scenario.name}</span>
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-black rounded-full transition-all"
                    style={{ width: `${scenario.total > 0 ? (scenario.completed / scenario.total) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400 w-12 text-right">
                  {scenario.completed}/{scenario.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 最近训练记录 */}
      <div>
        <h2 className="text-sm font-semibold mb-5">最近训练</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-gray-400">还没有训练记录，去选个场景开始练习吧。</p>
        ) : (
          <div className="space-y-1">
            {sessions.map((session: any) => (
              <div key={session.id} className="flex items-center justify-between py-4 border-b border-gray-100">
                <div>
                  <p className="text-sm font-medium">{session.levels?.title ?? '未知关卡'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {session.completed_at ? new Date(session.completed_at).toLocaleDateString('zh-CN', {
                      month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                    }) : '进行中'}
                  </p>
                </div>
                {session.score_overall != null && (
                  <span className="text-sm font-bold">{session.score_overall}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
