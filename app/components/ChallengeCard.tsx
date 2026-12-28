'use client'

import Link from 'next/link'
import { Challenge, PILLARS } from '@/lib/supabase'
import PillarBadge from './PillarBadge'
import ProgressBar from './ProgressBar'

interface ChallengeCardProps {
  challenge: Challenge
  showJoin?: boolean
  onJoin?: (id: string) => void
  compact?: boolean
}

export default function ChallengeCard({ challenge, showJoin, onJoin, compact }: ChallengeCardProps) {
  const pillar = PILLARS.find(p => p.key === challenge.pillar?.toLowerCase())
  const emoji = challenge.cover_emoji || pillar?.emoji || '🏆'
  const progress = challenge.progress ?? 0
  const participants = challenge.participants_count ?? 0

  return (
    <div className="dare-card p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-2xl shrink-0">{emoji}</span>
          <div className="min-w-0">
            <Link href={`/challenge/${challenge.id}`}>
              <h3 className="font-display text-xl uppercase truncate">
                {challenge.title}
              </h3>
            </Link>
            {!compact && challenge.description && (
              <p className="text-xs mt-0.5 truncate dare-muted">
                {challenge.description}
              </p>
            )}
          </div>
        </div>
        <PillarBadge pillar={challenge.pillar} size="sm" showLabel={false} />
      </div>

      {/* Stats */}
      <div className="flex items-center gap-3 text-xs dare-muted">
        <span>{participants} in</span>
        <span>Parked</span>
        {challenge.days_left !== undefined && (
          <span>{challenge.days_left}d left</span>
        )}
      </div>

      {/* Progress */}
      <ProgressBar value={progress} />

      {/* Join button */}
      {showJoin && onJoin && (
        <button
          onClick={() => onJoin(challenge.id)}
          className="dare-btn w-full"
        >
          Join Challenge
        </button>
      )}
    </div>
  )
}
