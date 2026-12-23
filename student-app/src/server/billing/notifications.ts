import { adminRest } from './db'

export async function notifyStudent(
  studentId: string,
  category: string,
  title: string,
  body: string,
  dedupeKey?: string,
) {
  try {
    await adminRest('pb_billing_notifications', {
      method: 'POST',
      body: {
        student_id: studentId,
        category,
        title,
        body,
        dedupe_key: dedupeKey ?? null,
      },
      prefer: 'return=minimal,resolution=ignore-duplicates',
    })
  } catch {
    /* notifications table optional until migration */
  }
}