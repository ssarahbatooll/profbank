import { getEnv } from '../env'

export type MedaiHistoryRole = 'user' | 'assistant'

export type MedaiHistoryMessage = {
  id: string
  role: MedaiHistoryRole
  content: string
  mode: string | null
  created_at: string
}

export type MedaiHistoryThread = {
  id: string
  question_id: string | null
  title: string
  updated_at: string
}

export type MedaiChatTurn = { prompt: string; reply: string }

function headers() {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  return {
    apikey: key,
    Authorization: 'Bearer ' + key,
    'Content-Type': 'application/json',
  }
}

async function rest<T>(path: string, init?: RequestInit): Promise<T> {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { ...headers(), ...(init?.headers ?? {}) },
  })
  if (!r.ok) {
    const text = await r.text().catch(() => '')
    throw new Error(text || 'Could not load Dr Cat history.')
  }
  if (r.status === 204) return undefined as T
  const raw = await r.text()
  return (raw ? JSON.parse(raw) : undefined) as T
}

export function turnsFromMessages(messages: { role: string; content: string }[]): MedaiChatTurn[] {
  const turns: MedaiChatTurn[] = []
  for (const message of messages) {
    if (message.role === 'user') {
      turns.push({ prompt: message.content, reply: '' })
    } else if (message.role === 'assistant' && turns.length) {
      turns[turns.length - 1] = { ...turns[turns.length - 1], reply: message.content }
    }
  }
  return turns.filter((turn) => turn.prompt)
}

export function historyForModel(messages: { role: string; content: string }[]) {
  return messages
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message) => ({
      role: message.role as MedaiHistoryRole,
      content: message.content.slice(0, 4000),
    }))
    .slice(-12)
}

async function questionTitle(questionId: string) {
  const env = getEnv()
  const r = await fetch(
    `${env.SUPABASE_URL}/rest/v1/pb_items?id=eq.${encodeURIComponent(questionId)}&select=subject,topic,stem&limit=1`,
    { headers: headers() },
  )
  if (!r.ok) return `Question ${questionId}`
  const rows = (await r.json()) as { subject?: string; topic?: string; stem?: string }[]
  const item = rows[0]
  if (!item) return `Question ${questionId}`
  if (item.subject && item.topic) return `${item.subject} · ${item.topic}`
  return (item.stem ?? `Question ${questionId}`).slice(0, 80)
}

export async function listMedaiThreads(userId: string): Promise<MedaiHistoryThread[]> {
  return rest<MedaiHistoryThread[]>(
    `pb_medai_threads?user_id=eq.${encodeURIComponent(userId)}&select=id,question_id,title,updated_at&order=updated_at.desc&limit=50`,
  )
}

export async function loadMedaiThread(
  userId: string,
  opts: { threadId?: string; questionId?: string | null },
): Promise<{ thread: MedaiHistoryThread; messages: MedaiHistoryMessage[] } | null> {
  const filters = [`user_id=eq.${encodeURIComponent(userId)}`, 'select=id,question_id,title,updated_at', 'limit=1']
  if (opts.threadId) filters.push(`id=eq.${encodeURIComponent(opts.threadId)}`)
  else if (opts.questionId) filters.push(`question_id=eq.${encodeURIComponent(opts.questionId)}`)
  else filters.push('question_id=is.null')
  const threads = await rest<MedaiHistoryThread[]>(`pb_medai_threads?${filters.join('&')}`)
  const thread = threads[0]
  if (!thread) return null
  const messages = await rest<MedaiHistoryMessage[]>(
    `pb_medai_messages?thread_id=eq.${encodeURIComponent(thread.id)}&user_id=eq.${encodeURIComponent(userId)}&select=id,role,content,mode,created_at&order=created_at.asc&limit=200`,
  )
  return { thread, messages }
}

export async function getOrCreateMedaiThread(userId: string, questionId?: string | null) {
  const existing = await loadMedaiThread(userId, { questionId: questionId ?? null })
  if (existing) return existing.thread
  const title = questionId ? await questionTitle(questionId) : 'General study chat'
  const created = await rest<MedaiHistoryThread[]>('pb_medai_threads', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      user_id: userId,
      question_id: questionId ?? null,
      title,
    }),
  })
  if (created[0]) return created[0]
  const raced = await loadMedaiThread(userId, { questionId: questionId ?? null })
  if (!raced) throw new Error('Could not start Dr Cat history.')
  return raced.thread
}

export async function appendMedaiTurn(input: {
  userId: string
  questionId?: string | null
  prompt: string
  reply: string
  mode?: string
}) {
  const thread = await getOrCreateMedaiThread(input.userId, input.questionId)
  await rest('pb_medai_messages', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify([
      {
        thread_id: thread.id,
        user_id: input.userId,
        role: 'user',
        content: input.prompt,
        mode: input.mode ?? null,
      },
      {
        thread_id: thread.id,
        user_id: input.userId,
        role: 'assistant',
        content: input.reply,
        mode: input.mode ?? null,
      },
    ]),
  })
  await rest(`pb_medai_threads?id=eq.${encodeURIComponent(thread.id)}&user_id=eq.${encodeURIComponent(input.userId)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ updated_at: new Date().toISOString() }),
  })
  return thread
}
