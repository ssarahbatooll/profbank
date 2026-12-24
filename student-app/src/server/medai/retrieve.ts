import { getEnv } from '../env'

export type MedaiBankHit = {
  id: string
  subject: string
  topic: string
  stem: string
  choices: string[]
  answer: number
  why: string
  ref: string
}

const STOP = new Set([
  'what', 'when', 'where', 'which', 'this', 'that', 'with', 'from', 'have', 'does',
  'about', 'please', 'explain', 'question', 'answer', 'would', 'could', 'should',
  'their', 'there', 'these', 'those', 'into', 'your', 'them', 'then', 'than',
])

export function medaiSearchTerms(text: string): string[] {
  return [...new Set((text.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).filter((word) => !STOP.has(word)))].slice(0, 5)
}

function headers() {
  const env = getEnv()
  return {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
    Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY!,
  }
}

async function fetchHits(path: string): Promise<MedaiBankHit[]> {
  const env = getEnv()
  const r = await fetch(env.SUPABASE_URL + path, { headers: headers() })
  if (!r.ok) return []
  return ((await r.json()) as MedaiBankHit[]).filter((row) => row.id && row.stem && row.choices?.length)
}

export async function retrieveMedaiBankContext(input: {
  message: string
  questionId?: string | null
  subject?: string | null
  topic?: string | null
  hideIds?: Set<string>
}): Promise<MedaiBankHit[]> {
  const seen = new Set<string>(input.hideIds ?? [])
  if (input.questionId) seen.add(input.questionId)
  const hits: MedaiBankHit[] = []
  const push = (rows: MedaiBankHit[]) => {
    for (const row of rows) {
      if (seen.has(row.id) || hits.length >= 6) continue
      seen.add(row.id)
      hits.push(row)
    }
  }

  if (input.subject && input.topic) {
    push(
      await fetchHits(
        `/rest/v1/pb_items?active=eq.true&subject=eq.${encodeURIComponent(input.subject)}&topic=eq.${encodeURIComponent(input.topic)}&select=id,subject,topic,stem,choices,answer,why,ref&limit=4`,
      ),
    )
  }

  const terms = medaiSearchTerms(input.message)
  for (const term of terms) {
    if (hits.length >= 6) break
    const safe = term.replace(/[^a-z0-9]/g, '')
    if (!safe) continue
    push(
      await fetchHits(
        `/rest/v1/pb_items?active=eq.true&or=(stem.ilike.*${safe}*,topic.ilike.*${safe}*)&select=id,subject,topic,stem,choices,answer,why,ref&limit=4`,
      ),
    )
  }
  return hits
}
