// supabase/functions/evaluate/index.ts
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// 注意：Access-Control-Allow-Origin: '*' 仅用于开发阶段，上线前应限定为实际前端域名
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const EVALUATE_SYSTEM_PROMPT = `你是一个专业的沟通训练评估专家。
根据用户的对话表现，从以下三个维度评分（每项0-100分）：
1. 流畅度：表达是否顺畅，无过多停顿/重复/语气词
2. 逻辑性：回答是否有结构，观点是否清晰有条理
3. 针对性：是否切题，是否直接回应了对方的问题

综合评分 = (流畅度 × 0.33 + 逻辑性 × 0.33 + 针对性 × 0.34)，四舍五入为整数。

必须返回以下 JSON 格式（不要有其他内容）：
{
  "score_overall": <number>,
  "score_fluency": <number>,
  "score_logic": <number>,
  "score_relevance": <number>,
  "feedback": "<针对本次对话的具体改进建议，2-3句话>",
  "sample_answer": "<针对第一个问题的范例回答，展示更好的表达方式>"
}`

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  // JWT 鉴权，与 chat 函数保持一致
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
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
      status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  // 检查 API Key
  const apiKey = Deno.env.get('DEEPSEEK_API_KEY')
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'AI service not configured' }), {
      status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  try {
    const { messages } = await req.json()
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid messages' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }
    const conversationText = messages
      .map((m: { role: string; content: string }) =>
        `${m.role === 'assistant' ? '面试官' : '用户'}：${m.content}`
      )
      .join('\n')

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: EVALUATE_SYSTEM_PROMPT },
          { role: 'user', content: `请评估以下对话：\n\n${conversationText}` },
        ],
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) throw new Error(`DeepSeek error: ${response.status}`)
    const data = await response.json()
    const result = JSON.parse(data.choices[0].message.content)

    return new Response(JSON.stringify(result), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
})
