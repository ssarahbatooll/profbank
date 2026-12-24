import { describe, expect, it } from 'vitest'
import { releaseStudySlot, studySlotSnapshot, tryAcquireStudySlot } from './study-limit'

describe('study concurrency limits', () => {
  it('caps in-flight work per student', () => {
    const user = 'student-limit-test'
    for (const op of ['load', 'module_open', 'questions', 'module_goto', 'review', 'flag', 'catalog', 'module_answer']) {
      expect(tryAcquireStudySlot(user, op)).toBe(true)
    }
    expect(tryAcquireStudySlot(user, 'module_skip')).toBe(false)
    for (const op of ['load', 'module_open', 'questions', 'module_goto', 'review', 'flag', 'catalog', 'module_answer']) {
      releaseStudySlot(user, op)
    }
    expect(studySlotSnapshot().inflight).toBe(0)
  })
})
