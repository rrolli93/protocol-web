import { createBrowserClient } from '@supabase/ssr'

export function supabaseBrowserConfig(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    throw new Error('Supabase is not configured')
  }
  return { url, anonKey }
}

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

export function createClient() {
  const { url, anonKey } = supabaseBrowserConfig()
  return createBrowserClient(url, anonKey)
}

export interface Challenge {
  id: string
  title: string
  description?: string
  pillar: string
  goal_value?: number
  goal_unit?: string
  goal_frequency?: string
  duration_days: number
  stake_per_user: number
  is_public: boolean
  status: string
  creator_id: string
  created_at: string
  starts_at?: string
  ends_at?: string
  contract_address?: string
  cover_emoji?: string
  invite_code?: string
  difficulty?: string
  max_participants?: number
  participants_count?: number
  pot_amount?: number
  days_left?: number
  progress?: number
}

export interface UserProfile {
  id: string
  username: string
  display_name?: string
  avatar_url?: string
  challenges_won?: number
  usdc_earned?: number
  streak?: number
}

export interface ChallengeParticipant {
  id: string
  challenge_id: string
  user_id: string
  progress: number
  joined_at: string
}

export { PILLARS } from '@/lib/pillars'
