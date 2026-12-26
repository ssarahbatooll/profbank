import { describe, expect, it } from 'vitest'
import { mergeModuleWrites, mergeRelatedLatest } from './practice'
import { resumeModuleIndex } from '@/lib/module-resume'
import type { Progress } from '@/lib/engine'

describe('module progress merge', () => {
  it('keeps both answers and ignores a repeated mutation id', () => {
    const merged = mergeModuleWrites(
      {
        ids: ['a', 'b'],
        index: 1,
        latest: { b: { pick: 1, ok: true, skipped: false, at: 20 } },
        attempts: [{ id: 'b', pick: 1, ok: true, skipped: false, at: 20, mutationId: 'm2' }],
      },
      {
        ids: ['a', 'b'],
        index: 0,
        latest: { a: { pick: 0, ok: false, skipped: false, at: 10 } },
        attempts: [
          { id: 'a', pick: 0, ok: false, skipped: false, at: 10, mutationId: 'm1' },
          { id: 'b', pick: 1, ok: true, skipped: false, at: 20, mutationId: 'm2' },
        ],
      },
    )
    expect(merged.latest.a?.ok).toBe(false)
    expect(merged.latest.b?.ok).toBe(true)
    expect(merged.attempts).toHaveLength(2)
    expect(merged.index).toBe(1)
  })

  it('carries main-topic attempts into a subtopic and resumes at the first unanswered question', () => {
    const progress = {
      tests: [],
      notes: {},
      flags: [],
      cards: [],
      tasks: [],
      modules: {
        'Medicine I::Gastroenterology': {
          ids: ['eso-1', 'eso-2', 'liv-1'],
          index: 2,
          latest: {
            'eso-1': { pick: 1, ok: true, skipped: false, at: 10 },
            'liv-1': { pick: 0, ok: false, skipped: false, at: 11 },
          },
          attempts: [],
        },
      },
    } as Progress
    const related = mergeRelatedLatest(progress, 'Medicine I', 'Diseases of the Esophagus', ['eso-1', 'eso-2'])
    expect(related.latest['eso-1']?.ok).toBe(true)
    expect(related.latest['liv-1']).toBeUndefined()
    expect(resumeModuleIndex(['eso-1', 'eso-2'], related.latest)).toBe(1)
  })
})
