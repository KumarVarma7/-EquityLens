'use client'

import { useEffect, useState } from 'react'

export type ThemeName = 'midnight' | 'professional' | 'exchange' | 'bloomberg' | 'ocean' | 'system'

const themes: { value: ThemeName; label: string }[] = [
  { value: 'midnight', label: 'Midnight Dark' },
  { value: 'professional', label: 'Professional Light' },
  { value: 'exchange', label: 'Exchange Green' },
  { value: 'bloomberg', label: 'Bloomberg Amber' },
  { value: 'ocean', label: 'Ocean Blue' },
  { value: 'system', label: 'System Default' },
]

export function ThemeSelector() {
  const [theme, setTheme] = useState<ThemeName>('midnight')

  useEffect(() => {
    const saved = window.localStorage.getItem('equitylens-theme') as ThemeName | null
    const initial = saved && themes.some((item) => item.value === saved) ? saved : 'midnight'
    setTheme(initial)
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const applySystemTheme = () => {
      document.documentElement.dataset.themeResolved =
        media.matches ? 'professional' : 'midnight'
    }
    if (theme === 'system') {
      applySystemTheme()
      media.addEventListener('change', applySystemTheme)
      return () => media.removeEventListener('change', applySystemTheme)
    }
    document.documentElement.removeAttribute('data-theme-resolved')
  }, [theme])

  function choose(next: ThemeName) {
    setTheme(next)
    document.documentElement.dataset.theme = next
    window.localStorage.setItem('equitylens-theme', next)
  }

  return (
    <label className="theme-selector" title="Select color theme">
      <span className="sr-only">Theme</span>
      <select value={theme} onChange={(event) => choose(event.target.value as ThemeName)} aria-label="Select color theme">
        {themes.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
      </select>
    </label>
  )
}
