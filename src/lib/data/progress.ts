// src/lib/data/progress.ts
import { createClient } from '@/lib/supabase/client'
import type { EvaluationResult } from '@/types/database'

export async function saveSessionAndUpdateProgress(
  levelId: number,
  messages: object[],
  evaluation: EvaluationResult
): Promise<{ nextLevelId: number | null }> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('未登录')

  // 一次查询获取当前关卡的 scenario_id 和 sort_order
  const { data: currentLevel, error: levelErr } = await supabase
    .from('levels')
    .select('id, scenario_id, sort_order')
    .eq('id', levelId)
    .single()
  if (levelErr || !currentLevel) throw new Error('关卡数据异常')

  // 保存训练会话
  await supabase.from('training_sessions').insert({
    user_id: user.id,
    level_id: levelId,
    messages,
    score_overall: evaluation.score_overall,
    score_fluency: evaluation.score_fluency,
    score_logic: evaluation.score_logic,
    score_relevance: evaluation.score_relevance,
    ai_feedback: evaluation.feedback,
    completed_at: new Date().toISOString(),
  })

  // 更新用户进度
  const { data: existing } = await supabase
    .from('user_progress')
    .select('best_score, attempt_count')
    .eq('user_id', user.id)
    .eq('level_id', levelId)
    .single()

  await supabase.from('user_progress').upsert({
    user_id: user.id,
    level_id: levelId,
    status: 'completed',
    best_score: Math.max(existing?.best_score ?? 0, evaluation.score_overall),
    attempt_count: (existing?.attempt_count ?? 0) + 1,
  })

  // 查询下一关（同场景，sort_order 更大的第一个）
  const { data: nextLevel } = await supabase
    .from('levels')
    .select('id')
    .eq('scenario_id', currentLevel.scenario_id)
    .gt('sort_order', currentLevel.sort_order)
    .order('sort_order')
    .limit(1)
    .single()

  if (nextLevel) {
    // 仅在用户尚无该关卡进度时解锁（避免覆盖已 completed 的状态）
    await supabase.from('user_progress').upsert({
      user_id: user.id,
      level_id: nextLevel.id,
      status: 'available',
      attempt_count: 0,
    }, { onConflict: 'user_id,level_id', ignoreDuplicates: true })
  }

  return { nextLevelId: nextLevel?.id ?? null }
}
