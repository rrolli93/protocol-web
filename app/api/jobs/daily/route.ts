import { gateJob, runExpireJob, runReleaseJob, runRetentionJob } from '@/lib/dare/jobs'
import { currentUser, json } from '@/lib/dare/http'
import { getRepo, getStripe } from '@/lib/dare/runtime'

async function run(request: Request) {
  const user = await currentUser()
  const gate = gateJob(user, request.headers.get('authorization'), request.headers.get('x-cron-secret'), process.env)
  if (!gate.ok) return json({ error: gate.error }, gate.status)
  const repo = getRepo()
  const stripe = getStripe()
  const expired = await runExpireJob(repo, stripe)
  const released = await runReleaseJob(repo, stripe)
  const removed = await runRetentionJob(repo)
  return json({ expired, released, removed })
}

export async function GET(request: Request) {
  return run(request)
}

export async function POST(request: Request) {
  return run(request)
}
