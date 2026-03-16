// src/app/(app)/scenarios/page.tsx
import Link from 'next/link'
import { getScenarios } from '@/lib/data/scenarios'

export default async function ScenariosPage() {
  const scenarios = await getScenarios()

  return (
    <div className="px-16 py-14">
      <h1 className="text-4xl font-bold tracking-tight mb-3">选择训练场景</h1>
      <p className="text-gray-400 text-base mb-12">
        选择你当前最需要提升的场景，从第一个关卡开始。
      </p>

      <div className="grid grid-cols-3 gap-4">
        {scenarios.slice(0, 4).map(scenario => (
          <Link
            key={scenario.id}
            href={`/scenarios/${scenario.id}`}
            className="border border-gray-200 rounded-xl p-7 hover:border-black transition-colors group"
          >
            <h2 className="text-lg font-semibold mb-2">{scenario.name}</h2>
            <p className="text-sm text-gray-500 leading-relaxed mb-4">
              {scenario.description}
            </p>
          </Link>
        ))}

        {/* 突发时刻：宽格 */}
        {scenarios[4] && (
          <Link
            href={`/scenarios/${scenarios[4].id}`}
            className="col-span-3 border border-gray-200 rounded-xl px-7 py-6 flex justify-between items-center hover:border-black transition-colors"
          >
            <div>
              <h2 className="text-lg font-semibold mb-1">{scenarios[4].name}</h2>
              <p className="text-sm text-gray-400">{scenarios[4].description}</p>
            </div>
            <span className="text-sm text-gray-400">5 个关卡 · 随机触发 →</span>
          </Link>
        )}
      </div>
    </div>
  )
}
