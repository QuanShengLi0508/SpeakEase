// src/lib/data/profile.ts
import { createClient } from '@/lib/supabase/server'

export async function getProfileData(userId: string) {
  const supabase = await createClient()

  const [{ data: sessions }, { data: progressRows }, { data: scenarios }] =
    await Promise.all([
      supabase
        .from('training_sessions')
        .select('id, level_id, score_overall, completed_at, levels(title, scenario_id)')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(10),
      supabase
        .from('user_progress')
        .select('level_id, status, best_score, levels(scenario_id)')
        .eq('user_id', userId),
      supabase
        .from('scenarios')
        .select('id, name')
        .order('sort_order'),
    ])

  return { sessions: sessions ?? [], progressRows: progressRows ?? [], scenarios: scenarios ?? [] }
}
