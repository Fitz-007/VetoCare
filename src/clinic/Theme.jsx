// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import React, { createContext, useContext, useLayoutEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import './theme.css'

const ThemeContext = createContext(null)
function initialTheme() {
  try {
    return localStorage.getItem('vetocare-theme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('vetocare-theme', theme)
    } catch {}
  }, [theme])
  const toggle = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))
  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}
export const useTheme = () => useContext(ThemeContext)
export function ThemeButton({ className = 'icon-button' }) {
  const { theme, toggle } = useTheme()
  const label = theme === 'dark' ? 'Thème clair' : 'Thème sombre'
  return (
    <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}
