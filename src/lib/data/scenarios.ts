// src/lib/data/scenarios.ts
import { createClient } from '@/lib/supabase/server'
import type { ScenarioRow, LevelRow, UserProgressRow } from '@/types/database'

export async function getScenarios(): Promise<ScenarioRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('scenarios')
    .select('*')
    .order('sort_order')
  if (error) throw error
  return data
}

export async function getLevelsWithProgress(
  scenarioId: number,
  userId: string
): Promise<(LevelRow & { progress: UserProgressRow | null })[]> {
  const supabase = await createClient()
  const { data: levels, error } = await supabase
    .from('levels')
    .select('*')
    .eq('scenario_id', scenarioId)
    .order('sort_order')
  if (error) throw error

  const { data: progressRows } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .in('level_id', levels.map(l => l.id))

  const progressMap = new Map(progressRows?.map(p => [p.level_id, p]) ?? [])

  return levels.map(level => ({
    ...level,
    progress: progressMap.get(level.id) ?? null,
  }))
}
