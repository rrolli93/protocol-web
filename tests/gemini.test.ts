import { describe, expect, it, vi } from 'vitest'
import { createProofChecker } from '@/lib/dare/ai'
import { GeminiProofChecker } from '@/lib/dare/gemini'

describe('Gemini proof checker', () => {
  it('retries a rate limit and then reads the model JSON', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response('slow down', { status: 429, headers: { 'retry-after': '0' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: '{"verdict":"unsure","confidence":0.4,"rep_count":null,"cut_detected":false,"concerns":[],"rationale":"Need a person.","code_word_heard":false}' }] } }],
      }), { status: 200, headers: { 'content-type': 'application/json' } }))

    const checker = new GeminiProofChecker('test-key', fetchImpl as unknown as typeof fetch)
    const result = await checker.check({
      rules: 'Read 20 pages',
      codeWord: 'amber-river',
      durationS: 20,
      bountyCents: 0,
    })
    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(fetchImpl.mock.calls[0][0]).toContain('gemini-3.5-flash-lite')
    expect(fetchImpl.mock.calls[0][1].headers['x-goog-api-key']).toBe('test-key')
    expect(result).toMatchObject({ verdict: 'unsure', confidence: 0.4 })
  })

  it('queues the proof when Gemini keeps failing', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('nope', { status: 500 }))
    const checker = new GeminiProofChecker('test-key', fetchImpl as unknown as typeof fetch)
    const result = await checker.check({
      rules: 'Read 20 pages',
      codeWord: 'amber-river',
      durationS: 20,
      bountyCents: 0,
    })
    expect(result).toMatchObject({ verdict: 'unsure', concerns: ['model unavailable'] })
  })

  it('does not treat a missing production provider as a configured model', () => {
    expect(createProofChecker({ VERCEL_ENV: 'production' }).id).toBe('unconfigured')
    expect(createProofChecker({ NODE_ENV: 'production' }).id).not.toBe('mock-proof-v1')
  })
})
