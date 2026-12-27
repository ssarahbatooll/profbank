export type StudyPlace = {
  view: string
  moduleSubject?: string
  moduleTopic?: string
  moduleIndex?: number
  resultsStarted?: number
}

const KEY = 'pbStudyPlace'

export function readStudyPlace(): StudyPlace | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const place = JSON.parse(raw) as StudyPlace
    if (!place || typeof place.view !== 'string' || !place.view) return null
    return place
  } catch {
    return null
  }
}

export function writeStudyPlace(place: StudyPlace) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(place))
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearStudyPlace() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
