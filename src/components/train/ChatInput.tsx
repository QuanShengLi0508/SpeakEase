// src/components/train/ChatInput.tsx
'use client'

import { useState, useRef } from 'react'

type ChatInputProps = {
  onSend: (text: string) => void
  disabled: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = value.trim()
    if (!text || disabled) return
    onSend(text)
    setValue('')
  }

  return (
    <form onSubmit={handleSubmit} className="px-16 py-5 border-t border-gray-100">
      <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="输入你的回复…"
          disabled={disabled}
          className="flex-1 bg-transparent text-sm outline-none placeholder-gray-400 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="w-8 h-8 bg-black text-white rounded-lg text-base disabled:opacity-30 flex items-center justify-center"
        >
          ↑
        </button>
      </div>
    </form>
  )
}
