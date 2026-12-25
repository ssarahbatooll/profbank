import { describe, expect, it, beforeEach } from 'vitest'
import { clearStudyPlace, readStudyPlace, writeStudyPlace } from './study-place'

const store = new Map<string, string>()
Object.defineProperty(globalThis, 'sessionStorage', {
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value) },
    removeItem: (key: string) => { store.delete(key) },
    clear: () => { store.clear() },
  },
})

describe('study place session restore', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('keeps the current module page across refresh', () => {
    writeStudyPlace({ view: 'Module', moduleSubject: 'Medicine I', moduleTopic: 'Cardiology', moduleIndex: 20 })
    expect(readStudyPlace()).toEqual({
      view: 'Module',
      moduleSubject: 'Medicine I',
      moduleTopic: 'Cardiology',
      moduleIndex: 20,
    })
    clearStudyPlace()
    expect(readStudyPlace()).toBeNull()
  })
})
