import { z } from 'zod'

const schema = z.object({
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SESSION_SECRET: z.string().min(16).optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-6-luna'),
  STANDARD_INTRO_URL: z.string().optional(),
  MEDAI_INTRO_URL: z.string().optional(),
  STANDARD_RENEWAL: z.string().optional(),
  MEDAI_RENEWAL: z.string().optional(),
})

export type ServerEnv = z.infer<typeof schema>

export function getEnv(): ServerEnv {
  return schema.parse({
    ...process.env,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY || process.env.OPENAI_KEY,
  })
}

export function supabaseConfigured(env = getEnv()) {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)
}