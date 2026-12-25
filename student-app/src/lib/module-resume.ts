export function resumeModuleIndex(
  ids: string[],
  latest: Record<string, unknown>,
  fallback = 0,
): number {
  if (!ids.length) return 0
  const next = ids.findIndex((id) => !latest[id])
  if (next >= 0) return next
  return Math.max(0, Math.min(ids.length - 1, fallback))
}

export function nextEligibleIndex(
  ids: string[],
  from: number,
  eligible: Set<string>,
  answered: Record<string, unknown>,
  direction: 1 | -1 = 1,
): number {
  if (!ids.length) return 0
  const start = Math.max(0, Math.min(ids.length - 1, from))
  if (eligible.has(ids[start]) || answered[ids[start]]) return start
  for (let step = 1; step < ids.length; step++) {
    const index = start + direction * step
    if (index < 0 || index >= ids.length) break
    if (eligible.has(ids[index]) || answered[ids[index]]) return index
  }
  for (let step = 1; step < ids.length; step++) {
    const index = start - direction * step
    if (index < 0 || index >= ids.length) break
    if (eligible.has(ids[index]) || answered[ids[index]]) return index
  }
  return start
}
