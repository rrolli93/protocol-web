import { createDareForUser } from '@/lib/dare/create-dare'
import { isUser, json, requireUser } from '@/lib/dare/http'
import { getRepo } from '@/lib/dare/runtime'
import { deadlineAtFromHoursOnServer } from '@/lib/dare/deadline'
import type { CreateDareInput } from '@/lib/dare/validation'

export async function POST(request: Request) {
  const user = await requireUser()
  if (!isUser(user)) return user
  const body = await request.json().catch(() => null) as (CreateDareInput & { deadlineHours?: number }) | null
  if (!body) return json({ error: 'Invalid JSON' }, 400)
  const hours = Number(body.deadlineHours)
  const input = hours === 24 || hours === 48 || hours === 168
    ? { ...body, deadlineAt: deadlineAtFromHoursOnServer(hours) }
    : body
  const created = await createDareForUser(input, user, getRepo())
  if (!created.ok) return json({ error: created.error }, created.status)
  return json({ dare: created.data, sharePath: `/dare/${created.data.id}/invite` }, 201)
}
