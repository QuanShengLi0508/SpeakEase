// src/components/train/HintPanel.tsx
type HintPanelProps = { hints: string[] }

export function HintPanel({ hints }: HintPanelProps) {
  return (
    <div className="w-64 border-l border-gray-100 px-6 py-8 flex flex-col gap-4">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">训练提示</p>
      {hints.map((hint, i) => (
        <div key={i} className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs text-gray-500 leading-relaxed">
          {hint}
        </div>
      ))}
    </div>
  )
}
