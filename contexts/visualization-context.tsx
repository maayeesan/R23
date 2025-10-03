'use client'

import { createContext, useContext, useState, ReactNode } from 'react'

interface VisualizationContextType {
  pythonOutput: string | null
  setPythonOutput: (output: string | null) => void
  selectedVisualization: string | null
  setSelectedVisualization: (vis: string | null) => void
}

const VisualizationContext = createContext<VisualizationContextType | undefined>(undefined)

export function VisualizationProvider({ children }: { children: ReactNode }) {
  const [pythonOutput, setPythonOutput] = useState<string | null>(null)
  const [selectedVisualization, setSelectedVisualization] = useState<string | null>(null)

  return (
    <VisualizationContext.Provider 
      value={{ 
        pythonOutput, 
        setPythonOutput,
        selectedVisualization,
        setSelectedVisualization
      }}
    >
      {children}
    </VisualizationContext.Provider>
  )
}

export function useVisualization() {
  const context = useContext(VisualizationContext)
  if (context === undefined) {
    throw new Error('useVisualization must be used within a VisualizationProvider')
  }
  return context
}