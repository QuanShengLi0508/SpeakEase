// src/app/(app)/train/[levelId]/result/page.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useTrainingStore } from '@/stores/trainingStore'
import { evaluateSession } from '@/lib/api/evaluate'
import { saveSessionAndUpdateProgress } from '@/lib/data/progress'
import type { EvaluationResult } from '@/types/database'

export default function ResultPage({ params }: { params: { levelId: string } }) {
  const levelId = params.levelId
  const [result, setResult] = useState<EvaluationResult | null>(null)
  const [nextLevelId, setNextLevelId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [showSample, setShowSample] = useState(false)
  const { messages, reset } = useTrainingStore()
  const evaluated = useRef(false)

  useEffect(() => {
    if (evaluated.current || messages.length === 0) {
      if (messages.length === 0) setLoading(false)
      return
    }
    evaluated.current = true
    evaluate()
  }, [])

  async function evaluate() {
    try {
      const evaluation = await evaluateSession(messages)
      const { nextLevelId: nextId } = await saveSessionAndUpdateProgress(
        Number(levelId), messages, evaluation
      )
      setResult(evaluation)
      setNextLevelId(nextId)
      reset() // 清空 store，防止重复评分
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-3">
        <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-400">AI 正在评分，请稍候…</p>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <p className="text-sm text-gray-400">
          {messages.length === 0 ? '训练记录已清空，请重新开始。' : '评分失败，请重试'}
        </p>
        <Link href={`/train/${levelId}`} className="text-sm underline text-black">
          重新训练
        </Link>
      </div>
    )
  }

  return (
    <div className="px-16 py-14 max-w-3xl">
      <Link href="/scenarios" className="text-sm text-gray-400 hover:text-black mb-10 inline-block">
        ← 返回场景
      </Link>

      <p className="text-xs text-gray-400 uppercase tracking-wider mb-4">本次训练评分</p>
      <div className="text-8xl font-bold tracking-[-3px] leading-none mb-2">
        {result.score_overall}
      </div>
      <p className="text-base text-gray-400 mb-10">
        综合得分 · 满分 100
      </p>

      {/* 三维度 */}
      <div className="grid grid-cols-3 border border-gray-100 rounded-xl overflow-hidden mb-10">
        {[
          { label: '流畅度', value: result.score_fluency },
          { label: '逻辑性', value: result.score_logic },
          { label: '针对性', value: result.score_relevance },
        ].map((dim, i) => (
          <div key={dim.label} className={`px-4 py-5 text-center ${i < 2 ? 'border-r border-gray-100' : ''}`}>
            <div className="text-2xl font-bold mb-1">{dim.value}</div>
            <div className="text-xs text-gray-400">{dim.label}</div>
          </div>
        ))}
      </div>

      {/* AI 反馈 */}
      <h3 className="text-sm font-semibold mb-3">AI 反馈</h3>
      <div className="text-sm text-gray-500 leading-relaxed bg-gray-50 border-l-4 border-black px-5 py-4 rounded-r-xl mb-8">
        {result.feedback}
      </div>

      {/* 范例回答 */}
      {result.sample_answer && (
        <div className="mb-8">
          <button
            onClick={() => setShowSample(!showSample)}
            className="text-sm font-medium underline text-gray-700 mb-3"
          >
            {showSample ? '收起范例回答' : '查看范例回答'}
          </button>
          {showSample && (
            <div className="text-sm text-gray-500 leading-relaxed bg-gray-50 px-5 py-4 rounded-xl">
              {result.sample_answer}
            </div>
          )}
        </div>
      )}

      {/* 操作按钮 */}
      <div className="flex gap-3 flex-wrap">
        {nextLevelId && (
          <Link
            href={`/train/${nextLevelId}`}
            className="bg-black text-white px-6 py-2.5 rounded-lg text-sm font-medium"
          >
            下一关 →
          </Link>
        )}
        <Link
          href={`/train/${levelId}`}
          className="border border-gray-200 text-black px-6 py-2.5 rounded-lg text-sm font-medium"
        >
          再练一次
        </Link>
        <Link
          href="/scenarios"
          className="border border-gray-200 text-black px-6 py-2.5 rounded-lg text-sm font-medium"
        >
          选其他场景
        </Link>
      </div>
    </div>
  )
}
