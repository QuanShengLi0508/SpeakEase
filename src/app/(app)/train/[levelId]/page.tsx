// src/app/(app)/train/[levelId]/page.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTrainingStore } from '@/stores/trainingStore'
import { sendMessage } from '@/lib/api/chat'
import { ChatMessages } from '@/components/train/ChatMessages'
import { ChatInput } from '@/components/train/ChatInput'
import { HintPanel } from '@/components/train/HintPanel'
import type { LevelRow } from '@/types/database'

// Next.js 15/16 Client Component: params is a Promise in server components,
// but for client components in Next.js 15+, params may still be synchronous
// We'll use the synchronous form for client components
export default function TrainPage({ params }: { params: { levelId: string } }) {
  const levelId = params.levelId
  const [level, setLevel] = useState<LevelRow | null>(null)
  const [sessionId] = useState(() => crypto.randomUUID())
  const router = useRouter()
  const store = useTrainingStore()
  const initialized = useRef(false)
  // 用 ref 追踪最新消息，避免 Zustand 快照竞态
  const messagesRef = useRef(store.messages)

  useEffect(() => {
    messagesRef.current = store.messages
  }, [store.messages])

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    store.reset()
    loadLevelAndStart()
  }, [])

  async function loadLevelAndStart() {
    const supabase = createClient()
    const { data } = await supabase
      .from('levels')
      .select('*')
      .eq('id', Number(levelId))
      .single()
    if (!data) { router.push('/scenarios'); return }
    setLevel(data)
    // AI 发送第一句话
    await getAIResponse(data, [])
  }

  async function getAIResponse(lvl: LevelRow, currentMessages: typeof store.messages) {
    store.startStreaming()
    await sendMessage(
      lvl.system_prompt,
      currentMessages,
      store.appendStreamChunk,
      store.finishStreaming,
      (err) => { store.finishStreaming(); console.error(err) }
    )
  }

  async function handleSend(text: string) {
    if (!level || store.isStreaming) return
    // 先构造新消息列表（不依赖 Zustand 状态更新后的快照）
    const newMessage = { role: 'user' as const, content: text, ts: Date.now() }
    const updatedMessages = [...messagesRef.current, newMessage]
    store.addUserMessage(text)
    messagesRef.current = updatedMessages

    if (updatedMessages.filter(m => m.role === 'user').length >= level.max_turns) {
      // 达到轮次上限，跳转评分
      router.push(`/train/${levelId}/result?session=${sessionId}`)
      return
    }

    await getAIResponse(level, updatedMessages)
  }

  function handleEnd() {
    router.push(`/train/${levelId}/result?session=${sessionId}`)
  }

  if (!level) return <div className="flex items-center justify-center h-screen text-sm text-gray-400">加载中…</div>

  return (
    <div className="flex flex-col h-screen">
      {/* 顶栏 */}
      <div className="flex justify-between items-center px-16 py-4 border-b border-gray-100">
        <div>
          <p className="text-sm font-semibold">{level.title}</p>
          <p className="text-xs text-gray-400 mt-0.5">训练对话进行中</p>
        </div>
        <button
          onClick={handleEnd}
          className="text-sm text-gray-500 border border-gray-200 px-4 py-2 rounded-lg"
        >
          结束训练
        </button>
      </div>

      {/* 主体 */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-col flex-1 overflow-hidden">
          <ChatMessages />
          <ChatInput onSend={handleSend} disabled={store.isStreaming} />
        </div>
        <HintPanel hints={level.hints} />
      </div>
    </div>
  )
}
