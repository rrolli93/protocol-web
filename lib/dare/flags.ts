export interface DareEnv {
  [key: string]: string | undefined
  NODE_ENV?: string
  VERCEL_ENV?: string
  DARE_PAID_MODE?: string
  DARE_STRIPE_MOCK?: string
  DARE_DEV_STORE?: string
  DARE_AI_PROVIDER?: string
  DARE_AI_API_KEY?: string
  DARE_AI_API_URL?: string
  DARE_AI_MODEL?: string
  DARE_AI_ALLOW_FIXTURES?: string
  GEMINI_API_KEY?: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?: string
  CRON_SECRET?: string
  DARE_ADMIN_EMAILS?: string
  DARE_ADMIN_IDS?: string
  NEXT_PUBLIC_SUPABASE_URL?: string
  NEXT_PUBLIC_SUPABASE_ANON_KEY?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  NEXT_PUBLIC_APP_URL?: string
}

export function isProductionRuntime(env: DareEnv = process.env): boolean {
  return env.VERCEL_ENV === 'production' || env.NODE_ENV === 'production'
}

export function paidModeEnabled(env: DareEnv = process.env): boolean {
  return env.DARE_PAID_MODE === 'true'
}

export function supabaseConfigured(env: DareEnv = process.env): boolean {
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY)
}

/**
 * In-memory demo store. Never inferred from missing keys.
 * Production refuses it even if the flag is set.
 */
export function devStoreEnabled(env: DareEnv = process.env): boolean {
  if (isProductionRuntime(env)) return false
  return env.DARE_DEV_STORE === 'memory'
}

/**
 * Simulated checkout. Requires an explicit mock flag and is refused in production.
 */
export function simulatedPayments(env: DareEnv = process.env): boolean {
  if (isProductionRuntime(env)) return false
  return env.DARE_STRIPE_MOCK === 'true'
}

export function stripeMockEnabled(env: DareEnv = process.env): boolean {
  return simulatedPayments(env)
}

export function aiFixturesAllowed(env: DareEnv = process.env): boolean {
  if (isProductionRuntime(env)) return false
  return env.DARE_AI_ALLOW_FIXTURES === 'true'
}

export function adminEmails(env: DareEnv = process.env): string[] {
  return (env.DARE_ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

export function adminIds(env: DareEnv = process.env): string[] {
  return (env.DARE_ADMIN_IDS ?? '')
    .split(',')
    .map((id) => id.trim().toLowerCase())
    .filter(Boolean)
}

export function isAdminEmail(email: string | null | undefined, env: DareEnv = process.env): boolean {
  if (!email) return false
  return adminEmails(env).includes(email.toLowerCase())
}

export function isAdminId(id: string | null | undefined, env: DareEnv = process.env): boolean {
  if (!id) return false
  return adminIds(env).includes(id.toLowerCase())
}

export function assertRuntimeConfig(env: DareEnv = process.env): void {
  if (devStoreEnabled(env)) return
  if (!supabaseConfigured(env)) {
    throw new Error('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY, or set DARE_DEV_STORE=memory for local demo.')
  }
}
