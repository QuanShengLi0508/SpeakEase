// src/lib/api/chat.ts
import { createClient } from '@/lib/supabase/client'

export async function sendMessage(
  systemPrompt: string,
  messages: Array<{ role: string; content: string }>,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: string) => void
) {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) { onError('未登录'); return }

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/chat`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ systemPrompt, messages }),
    }
  )

  if (!response.ok || !response.body) {
    onError('AI 服务暂时不可用，请稍后重试')
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) { onDone(); break }

    const chunk = decoder.decode(value, { stream: true })
    // 解析 SSE data 行
    const lines = chunk.split('\n').filter(l => l.startsWith('data: '))
    for (const line of lines) {
      const data = line.slice(6)
      if (data === '[DONE]') { onDone(); return }
      try {
        const parsed = JSON.parse(data)
        const text = parsed.choices?.[0]?.delta?.content
        if (text) onChunk(text)
      } catch {}
    }
  }
}
