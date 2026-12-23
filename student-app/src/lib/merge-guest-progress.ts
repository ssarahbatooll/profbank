import type { Progress } from './engine'

/** Merge guest attempts into a new account without duplicating question ids. */
export function mergeGuestProgress(
  account: Progress,
  guest: Progress | null | undefined,
  allowedIds: Set<string>,
): Progress {
  if (!guest?.tests?.length) return account
  const out = structuredClone(account)
  const seen = new Set<string>()
  for (const t of out.tests) {
    for (const a of t.answers) seen.add(a.id)
  }
  for (const gt of guest.tests) {
    for (const a of gt.answers) {
      if (!allowedIds.has(a.id) || seen.has(a.id)) continue
      seen.add(a.id)
      out.tests.push({
        ids: [a.id],
        answers: [a],
        started: gt.started,
        until: 0,
        done: true,
      })
    }
  }
  for (const id of guest.flags ?? []) {
    if (allowedIds.has(id) && !out.flags.includes(id)) out.flags.push(id)
  }
  return out
}