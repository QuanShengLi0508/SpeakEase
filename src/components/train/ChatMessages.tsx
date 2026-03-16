// src/components/train/ChatMessages.tsx
'use client'

import { useTrainingStore } from '@/stores/trainingStore'

export function ChatMessages() {
  const { messages, isStreaming, streamingContent } = useTrainingStore()

  return (
    <div className="flex-1 overflow-y-auto px-16 py-10 space-y-8">
      {messages.map((msg, i) => (
        <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} max-w-2xl ${msg.role === 'user' ? 'ml-auto' : ''}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${msg.role === 'assistant' ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'}`}>
            {msg.role === 'assistant' ? 'AI' : '我'}
          </div>
          <div>
            <p className={`text-xs text-gray-400 mb-2 ${msg.role === 'user' ? 'text-right' : ''}`}>
              {msg.role === 'assistant' ? '面试官' : '我'}
            </p>
            <p className="text-sm leading-relaxed text-[#0d0d0d]">{msg.content}</p>
          </div>
        </div>
      ))}

      {isStreaming && streamingContent && (
        <div className="flex gap-4 max-w-2xl">
          <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
            AI
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-2">面试官</p>
            <p className="text-sm leading-relaxed text-[#0d0d0d]">
              {streamingContent}<span className="animate-pulse">▋</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
