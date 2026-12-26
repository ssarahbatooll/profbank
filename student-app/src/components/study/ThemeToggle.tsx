'use client'

import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

const KEY = 'pbTheme'

export function readTheme(): 'day' | 'night' {
  try {
    return localStorage.getItem(KEY) === 'night' ? 'night' : 'day'
  } catch {
    return 'day'
  }
}

export function applyTheme(theme: 'day' | 'night') {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* ignore */
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<'day' | 'night'>('day')
  useEffect(() => {
    const current = readTheme()
    setTheme(current)
    applyTheme(current)
  }, [])
  const night = theme === 'night'
  return (
    <button
      type="button"
      className="pb-header-link"
      aria-pressed={night}
      onClick={() => {
        const next = night ? 'day' : 'night'
        setTheme(next)
        applyTheme(next)
      }}
    >
      {night ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
      {night ? 'Day' : 'Night'}
    </button>
  )
}
