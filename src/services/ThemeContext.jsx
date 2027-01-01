import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

const STORAGE_KEY = 'iqqa-theme'
const THEME_EVENT = 'iqqa-theme-change'
const ThemeContext = globalThis.__iqqaThemeContext || (globalThis.__iqqaThemeContext = createContext(null))

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {}
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function applyThemeToDom(theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const dark = theme === 'dark'
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', dark ? '#0a0a0a' : '#ffffff')
  try { localStorage.setItem(STORAGE_KEY, theme) } catch {}
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readInitialTheme)

  useEffect(() => {
    applyThemeToDom(theme)
  }, [theme])

  useEffect(() => {
    const sync = (event) => {
      if (event.detail === 'dark' || event.detail === 'light') setThemeState(event.detail)
    }
    window.addEventListener(THEME_EVENT, sync)
    return () => window.removeEventListener(THEME_EVENT, sync)
  }, [])

  const setTheme = useCallback((next) => {
    setThemeState((current) => {
      const value = typeof next === 'function' ? next(current) : next
      applyThemeToDom(value)
      return value
    })
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [setTheme])

  return <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', setTheme, toggleTheme }}>
    {children}
  </ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  const [fallbackTheme, setFallbackTheme] = useState(readInitialTheme)

  const setFallback = useCallback((next) => {
    const current = readInitialTheme()
    const value = typeof next === 'function' ? next(current) : next
    applyThemeToDom(value)
    setFallbackTheme(value)
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: value }))
  }, [])

  const toggleFallback = useCallback(() => {
    setFallback((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [setFallback])

  if (context) return context
  return { theme: fallbackTheme, isDark: fallbackTheme === 'dark', setTheme: setFallback, toggleTheme: toggleFallback }
}

export function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme()
  return <button type="button" onClick={toggleTheme}
    aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    className={`btn-animated inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-surface p-2 text-sm font-semibold text-muted hover:border-accent/40 hover:bg-canvas hover:text-ink hover:shadow-sm [&>svg]:transition-transform [&>svg]:duration-300 hover:[&>svg]:rotate-12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}>
    {isDark ? <Sun size={16} className="text-accent" aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
  </button>
}
