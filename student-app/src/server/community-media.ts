import { getEnv } from './env'

export const COMMUNITY_BUCKET = 'community-images'
const MAX_IMAGE_BYTES = 4 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

function storageHeaders(contentType?: string) {
  const env = getEnv()
  const key = env.SUPABASE_SERVICE_ROLE_KEY!
  return {
    apikey: key,
    Authorization: 'Bearer ' + key,
    ...(contentType ? { 'Content-Type': contentType } : {}),
  }
}

export function communityImagePath(userId: string, filename: string) {
  return `posts/${userId}/${filename}`
}

export function isOwnedCommunityImagePath(userId: string, path: string) {
  return path.startsWith(`posts/${userId}/`) && !path.includes('..') && path.length < 240
}

export async function ensureCommunityBucket() {
  const env = getEnv()
  const existing = await fetch(`${env.SUPABASE_URL}/storage/v1/bucket/${COMMUNITY_BUCKET}`, {
    headers: storageHeaders(),
  })
  if (existing.ok) return
  const created = await fetch(`${env.SUPABASE_URL}/storage/v1/bucket`, {
    method: 'POST',
    headers: { ...storageHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: COMMUNITY_BUCKET,
      name: COMMUNITY_BUCKET,
      public: false,
      file_size_limit: MAX_IMAGE_BYTES,
      allowed_mime_types: [...ALLOWED_TYPES],
    }),
  })
  if (!created.ok && created.status !== 409) {
    throw new Error('Could not prepare community pictures.')
  }
}

export function assertCommunityImage(file: { type: string; size: number }) {
  if (!ALLOWED_TYPES.has(file.type)) throw new Error('Use a JPG, PNG, WEBP, or GIF picture.')
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) throw new Error('Use a picture smaller than 4 MB.')
}

export async function uploadCommunityImage(userId: string, bytes: Buffer, contentType: string) {
  await ensureCommunityBucket()
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : contentType === 'image/gif' ? 'gif' : 'jpg'
  const path = communityImagePath(userId, `${Date.now()}-${crypto.randomUUID()}.${ext}`)
  const env = getEnv()
  const uploaded = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${COMMUNITY_BUCKET}/${path}`, {
    method: 'POST',
    headers: { ...storageHeaders(contentType), 'x-upsert': 'false' },
    body: new Uint8Array(bytes),
  })
  if (!uploaded.ok) throw new Error('Could not save that picture.')
  return path
}

export async function downloadCommunityImage(path: string) {
  const env = getEnv()
  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${COMMUNITY_BUCKET}/${path}`, {
    headers: storageHeaders(),
  })
  if (!r.ok) return null
  return {
    bytes: Buffer.from(await r.arrayBuffer()),
    contentType: r.headers.get('content-type') || 'image/jpeg',
  }
}

export async function uploadExplanationImage(bytes: Buffer, contentType: string) {
  await ensureCommunityBucket()
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : contentType === 'image/gif' ? 'gif' : 'jpg'
  const name = `${Date.now()}-${crypto.randomUUID()}.${ext}`
  const env = getEnv()
  const uploaded = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${COMMUNITY_BUCKET}/explanations/${name}`, {
    method: 'POST',
    headers: { ...storageHeaders(contentType), 'x-upsert': 'false' },
    body: new Uint8Array(bytes),
  })
  if (!uploaded.ok) throw new Error('Could not save that picture.')
  return name
}
