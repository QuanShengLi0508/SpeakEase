// src/lib/api/evaluate.ts
import { createClient } from '@/lib/supabase/client'
import type { ChatMessage, EvaluationResult } from '@/types/database'

export async function evaluateSession(
  messages: ChatMessage[]
): Promise<EvaluationResult> {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('未登录')

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/evaluate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ messages }),
    }
  )
  if (!response.ok) throw new Error('评分服务暂时不可用')
  return response.json()
}
