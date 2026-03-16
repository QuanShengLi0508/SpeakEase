// supabase/functions/chat/index.ts
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'
const QWEN_API_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'
const TIMEOUT_MS = 10000

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  // 验证 JWT，确保只有已登录用户可调用
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  )
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  // 检查必要的环境变量
  const deepseekKey = Deno.env.get('DEEPSEEK_API_KEY')
  const qwenKey = Deno.env.get('QWEN_API_KEY')
  if (!deepseekKey || !qwenKey) {
    return new Response(JSON.stringify({ error: 'AI service not configured' }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  try {
    const { messages, systemPrompt } = await req.json()

    if (!Array.isArray(messages) || !systemPrompt) {
      return new Response(JSON.stringify({ error: 'Invalid request' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })),
    ]

    const stream = await callAIWithFallback(apiMessages, deepseekKey, qwenKey)
    return new Response(stream, {
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
})

async function callAIWithFallback(
  messages: object[],
  deepseekKey: string,
  qwenKey: string
): Promise<ReadableStream> {
  try {
    return await callDeepSeek(messages, deepseekKey)
  } catch {
    // 降级到通义 Qwen
    return await callQwen(messages, qwenKey)
  }
}

async function callDeepSeek(messages: object[], apiKey: string): Promise<ReadableStream> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: 'deepseek-chat', messages, stream: true }),
    signal: controller.signal,
  })
  clearTimeout(timer)

  if (!response.ok) throw new Error(`DeepSeek error: ${response.status}`)
  return response.body!
}

async function callQwen(messages: object[], apiKey: string): Promise<ReadableStream> {
  const response = await fetch(QWEN_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: 'qwen-plus', messages, stream: true }),
  })
  if (!response.ok) throw new Error(`Qwen error: ${response.status}`)
  return response.body!
}
