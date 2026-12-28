'use client'

interface Stat {
  label: string
  value: string | number
  color?: string
}

interface StatsRowProps {
  stats: Stat[]
}

export default function StatsRow({ stats }: StatsRowProps) {
  return (
    <div
      className="grid gap-px overflow-hidden"
      style={{
        gridTemplateColumns: `repeat(${stats.length}, 1fr)`,
        backgroundColor: 'var(--dare-line)',
        borderRadius: 12,
      }}
    >
      {stats.map((stat, i) => (
        <div
          key={i}
          className="flex flex-col items-center justify-center py-4 px-2"
          style={{ backgroundColor: 'var(--dare-surface)' }}
        >
          <span className="font-nums text-2xl" style={{ color: stat.color ?? 'var(--dare-ink)' }}>
            {stat.value}
          </span>
          <span className="text-xs mt-1 text-center dare-muted">
            {stat.label}
          </span>
        </div>
      ))}
    </div>
  )
}
