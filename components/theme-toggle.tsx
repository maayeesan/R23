'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Palette, Check } from 'lucide-react'

export type Theme = 'light' | 'dark' | 'tomorrow-night-blue' | 'tomorrow-night-blue-light' | 'tomorrow-night-blue-dark' | 'solarized-dark' | 'abyss'

// Utility function to check if a theme is dark
export const isThemeDark = (theme: Theme): boolean => {
  return theme !== 'light'
}

// Utility function to get the current theme from DOM
export const getCurrentThemeFromDOM = (): Theme => {
  const root = document.documentElement
  if (root.classList.contains('tomorrow-night-blue-light')) return 'tomorrow-night-blue-light'
  if (root.classList.contains('tomorrow-night-blue-dark')) return 'tomorrow-night-blue-dark'
  if (root.classList.contains('tomorrow-night-blue')) return 'tomorrow-night-blue'
  if (root.classList.contains('solarized-dark')) return 'solarized-dark'
  if (root.classList.contains('abyss')) return 'abyss'
  if (root.classList.contains('dark')) return 'dark'
  return 'light'
}

interface ThemeToggleProps {
  onThemeChange?: (theme: Theme) => void
}

const themes = [
  { id: 'light' as Theme, name: 'Light', description: 'Default light theme', isDark: false },
  { id: 'dark' as Theme, name: 'Qoder Dark', description: 'Dark theme with green accents', isDark: true },
  { id: 'tomorrow-night-blue' as Theme, name: 'Tomorrow Night Blue', description: 'Authentic Qoder IDE colors (#1e2a3e)', isDark: true },
  { id: 'tomorrow-night-blue-light' as Theme, name: 'Tomorrow Night Blue (Light)', description: 'Lighter variant (#334155)', isDark: true },
  { id: 'tomorrow-night-blue-dark' as Theme, name: 'Tomorrow Night Blue (Dark)', description: 'Darker variant (#0f172a)', isDark: true },
  { id: 'solarized-dark' as Theme, name: 'Solarized Dark', description: 'Popular Solarized color scheme', isDark: true },
  { id: 'abyss' as Theme, name: 'Abyss', description: 'Deep dark theme with purple accents', isDark: true },
]

export function ThemeToggle({ onThemeChange }: ThemeToggleProps) {
  const [currentTheme, setCurrentTheme] = useState<Theme>('dark')

  useEffect(() => {
    // Load saved theme from localStorage
    const savedTheme = localStorage.getItem('theme') as Theme || 'dark'
    setCurrentTheme(savedTheme)
    applyTheme(savedTheme)
  }, [])

  const applyTheme = (theme: Theme) => {
    const root = document.documentElement
    
    // Remove all theme classes
    root.classList.remove('light', 'dark', 'tomorrow-night-blue', 'tomorrow-night-blue-light', 'tomorrow-night-blue-dark', 'solarized-dark', 'abyss')
    
    // Apply new theme class
    if (theme !== 'light') {
      root.classList.add(theme)
    }
    
    // Save to localStorage
    localStorage.setItem('theme', theme)
    
    // Force a repaint to ensure theme changes are applied immediately
    root.style.colorScheme = theme === 'light' ? 'light' : 'dark'
  }

  const handleThemeChange = (theme: Theme) => {
    setCurrentTheme(theme)
    applyTheme(theme)
    onThemeChange?.(theme)
  }

  const getCurrentThemeName = () => {
    return themes.find(t => t.id === currentTheme)?.name || 'Unknown'
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="status-item border-none rounded-none h-full px-2 text-sm hover:bg-accent hover:text-accent-foreground"
        >
          <Palette className="h-3 w-3 mr-1" />
          {getCurrentThemeName()}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {themes.map((theme) => (
          <DropdownMenuItem
            key={theme.id}
            onClick={() => handleThemeChange(theme.id)}
            className="flex items-center justify-between cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-medium">{theme.name}</span>
              <span className="text-xs text-muted-foreground">{theme.description}</span>
            </div>
            {currentTheme === theme.id && (
              <Check className="h-4 w-4 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}