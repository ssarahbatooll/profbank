export type TimingMark = { name: string; ms: number }

export function createStudyTimer() {
  const started = Date.now()
  const marks: TimingMark[] = []
  let last = started
  return {
    mark(name: string) {
      const now = Date.now()
      marks.push({ name, ms: now - last })
      last = now
    },
    header() {
      const total = Date.now() - started
      return [`study;dur=${total}`, ...marks.map((mark) => `${mark.name};dur=${mark.ms}`)].join(', ')
    },
    snapshot() {
      return { total: Date.now() - started, marks }
    },
  }
}
