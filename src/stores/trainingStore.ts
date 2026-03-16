// src/stores/trainingStore.ts
import { create } from 'zustand'
import type { ChatMessage } from '@/types/database'

type TrainingState = {
  messages: ChatMessage[]
  isStreaming: boolean
  streamingContent: string
  addUserMessage: (content: string) => void
  startStreaming: () => void
  appendStreamChunk: (chunk: string) => void
  finishStreaming: () => void
  reset: () => void
}

export const useTrainingStore = create<TrainingState>((set) => ({
  messages: [],
  isStreaming: false,
  streamingContent: '',

  addUserMessage: (content) =>
    set((s) => ({
      messages: [...s.messages, { role: 'user', content, ts: Date.now() }],
    })),

  startStreaming: () => set({ isStreaming: true, streamingContent: '' }),

  appendStreamChunk: (chunk) =>
    set((s) => ({ streamingContent: s.streamingContent + chunk })),

  finishStreaming: () =>
    set((s) => ({
      isStreaming: false,
      streamingContent: '',
      messages: [
        ...s.messages,
        { role: 'assistant', content: s.streamingContent, ts: Date.now() },
      ],
    })),

  reset: () => set({ messages: [], isStreaming: false, streamingContent: '' }),
}))
