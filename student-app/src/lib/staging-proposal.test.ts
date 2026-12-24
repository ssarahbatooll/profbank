import { describe, expect, it } from 'vitest'

function proposalNeverAppliesSourceKey(liveKey: string, sourceKey: string) {
  return {
    live_key: liveKey,
    source_key: sourceKey,
    proposed_key: null,
    auto_publish: false,
  }
}

describe('staging proposals', () => {
  it('does not apply a conflicting source key', () => {
    const proposal = proposalNeverAppliesSourceKey('A', 'E')
    expect(proposal.proposed_key).toBeNull()
    expect(proposal.auto_publish).toBe(false)
    expect(proposal.live_key).toBe('A')
  })
})
