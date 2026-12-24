/**
 * Resolves Postgres URL from LockinDoc env naming (all caps).
 * Priority: DATABASE_URL → SUPABASE_TRANSACTION_POOLER (+ password substitution).
 */
function applyPassword(url, env) {
  const password =
    env.SUPABASE_DATABASE_PASSWORD?.trim() ||
    env.SUPABASE_DATABASE_PASSWORDS?.trim() ||
    ''
  const placeholders = ['[YOUR-DATABASE-PASSWORD]', '[password]', '<password>']
  let out = url
  const needsPassword = placeholders.some((p) => out.includes(p))
  if (needsPassword) {
    if (!password) {
      throw new Error(
        'Connection string has a password placeholder. Set SUPABASE_DATABASE_PASSWORD (or SUPABASE_DATABASE_PASSWORDS).',
      )
    }
    const encoded = encodeURIComponent(password)
    for (const p of placeholders) {
      out = out.split(p).join(encoded)
    }
  }
  return out
}

export function resolveDatabaseUrl(env = process.env) {
  if (env.DATABASE_URL?.trim()) {
    return applyPassword(env.DATABASE_URL.trim(), env)
  }

  for (const key of ['SUPABASE_DIRECT_URL', 'SUPABASE_SESSION_POOLER', 'SUPABASE_DB_URL']) {
    const direct = env[key]?.trim()
    if (direct) {
      return applyPassword(direct, env)
    }
  }

  const pooler = env.SUPABASE_TRANSACTION_POOLER?.trim()
  if (!pooler) return null

  let url = applyPassword(pooler, env)

  if (!url.startsWith('postgresql://') && !url.startsWith('postgres://')) {
    throw new Error('SUPABASE_TRANSACTION_POOLER must be a postgresql:// connection string.')
  }

  return url
}