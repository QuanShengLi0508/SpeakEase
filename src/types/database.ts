// src/types/database.ts
export type ScenarioRow = {
  id: number
  name: string
  description: string
  sort_order: number
}

export type LevelRow = {
  id: number
  scenario_id: number
  title: string
  system_prompt: string
  hints: string[]
  sample_answer: string | null
  max_turns: number
  sort_order: number
}

export type TrainingSessionRow = {
  id: string
  user_id: string
  level_id: number
  messages: ChatMessage[]
  score_overall: number | null
  score_fluency: number | null
  score_logic: number | null
  score_relevance: number | null
  ai_feedback: string | null
  created_at: string
  completed_at: string | null
}

export type UserProgressRow = {
  user_id: string
  level_id: number
  status: 'locked' | 'available' | 'completed'
  best_score: number | null
  attempt_count: number
}

export type ChatMessage = {
  role: 'assistant' | 'user'
  content: string
  ts: number
}

export type EvaluationResult = {
  score_overall: number
  score_fluency: number
  score_logic: number
  score_relevance: number
  feedback: string
  sample_answer: string
}
