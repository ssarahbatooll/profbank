export const MEDAI_PROMPT_VERSION = '2026-03-24-v1'

export type MedaiTutorMode =
  | 'explain_question'
  | 'explain_options'
  | 'simplify'
  | 'deep_understanding'
  | 'clinical_reasoning'
  | 'compare_conditions'
  | 'high_yield'
  | 'flashcard'
  | 'viva'
  | 'test_understanding'
  | 'follow_up'

export const MEDAI_MODE_LABELS: Record<MedaiTutorMode, string> = {
  explain_question: 'Explain this question',
  explain_options: 'Explain each option',
  simplify: 'Simplify the concept',
  deep_understanding: 'Deep understanding',
  clinical_reasoning: 'Clinical reasoning',
  compare_conditions: 'Compare conditions',
  high_yield: 'High-yield notes',
  flashcard: 'Create a flashcard',
  viva: 'Viva mode',
  test_understanding: 'Test my understanding',
  follow_up: 'Follow-up',
}

export function modeInstruction(mode: MedaiTutorMode): string {
  switch (mode) {
    case 'explain_question':
      return 'Give a structured explanation: key clues, educational reasoning, underlying concept, and a concise high-yield takeaway. State the official LockinDoc answer when the key is supplied.'
    case 'explain_options':
      return 'Explain every option: why the keyed answer fits and why each distractor does not (or when a distractor might apply elsewhere).'
    case 'simplify':
      return 'Teach the core concept in accessible language for a final-year MBBS student. Define difficult terms briefly.'
    case 'deep_understanding':
      return 'Go deeper on mechanisms, pathophysiology, and links to related topics. Stay examination-focused.'
    case 'clinical_reasoning':
      return 'Walk through which findings matter, how they narrow the diagnosis, and the reasoning path to the keyed answer.'
    case 'compare_conditions':
      return 'Compare closely related conditions relevant to this question. Use a short comparison table when helpful.'
    case 'high_yield':
      return 'Produce concise revision bullets suitable for exam prep. No fluff.'
    case 'flashcard':
      return 'Propose one focused front/back flashcard pair from this question. Mark it clearly as AI-generated study material.'
    case 'viva':
      return 'Ask ONE relevant viva-style question, then wait for the student reply in follow-up. Do not answer your own viva question yet.'
    case 'test_understanding':
      return 'Create a tiny comprehension check (2–3 short questions). Label as AI-generated practice, not official bank content.'
    default:
      return 'Answer the student follow-up directly. If a current MCQ is supplied, stay tied to it and prior turns. If no MCQ is supplied, teach from the related LockinDoc items and the student question.'
  }
}