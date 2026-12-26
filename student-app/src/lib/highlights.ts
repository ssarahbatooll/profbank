import type { HighlightSpan } from './engine'

export function spansFor(highlights: Record<string, HighlightSpan[]> | undefined, id: string, field: string) {
  return (highlights?.[id] ?? []).filter((span) => span.field === field && span.end > span.start)
}

export function addSpan(spans: HighlightSpan[], next: HighlightSpan): HighlightSpan[] {
  const merged = [...spans, next]
    .filter((span) => span.end > span.start)
    .sort((a, b) => a.start - b.start || a.end - b.end)
  const out: HighlightSpan[] = []
  for (const span of merged) {
    const last = out.at(-1)
    if (last && last.field === span.field && span.start <= last.end) {
      last.end = Math.max(last.end, span.end)
    } else {
      out.push({ ...span })
    }
  }
  return out.slice(0, 40)
}

export function clearField(spans: HighlightSpan[], field: string) {
  return spans.filter((span) => span.field !== field)
}

export function renderHighlighted(text: string, spans: HighlightSpan[]) {
  if (!spans.length) return [{ text, mark: false }]
  const cuts = new Set<number>([0, text.length])
  for (const span of spans) {
    cuts.add(Math.max(0, Math.min(text.length, span.start)))
    cuts.add(Math.max(0, Math.min(text.length, span.end)))
  }
  const points = [...cuts].sort((a, b) => a - b)
  const parts: { text: string; mark: boolean }[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i]
    const end = points[i + 1]
    if (end <= start) continue
    const mark = spans.some((span) => span.start <= start && span.end >= end)
    parts.push({ text: text.slice(start, end), mark })
  }
  return parts
}
