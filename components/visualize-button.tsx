'use client'

import React from 'react'
import { Eye, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface VisualizeButtonProps {
  pythonResults: string
  onVisualize: () => void
  className?: string
}

// Check if results contain statistical data worth visualizing
const shouldShowVisualizeButton = (output: string): boolean => {
  return (
    output.includes('Correlation Matrix') ||
    output.includes('Descriptive Statistics') ||
    output.includes('t-test results') ||
    output.includes('treatment_group') ||
    output.includes('T-test results') ||
    output.includes('mean') ||
    output.includes('std') ||
    output.includes('Control') ||
    output.includes('Treatment')
  )
}

export function VisualizeButton({ pythonResults, onVisualize, className = '' }: VisualizeButtonProps) {
  // Only show button if results contain statistical data
  if (!shouldShowVisualizeButton(pythonResults)) {
    return null
  }

  return (
    <Button 
      onClick={onVisualize}
      variant="outline"
      size="sm"
      className={`inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200 ${className}`}
    >
      <Eye className="h-4 w-4" />
      Visualize Results
    </Button>
  )
}

// Alternative button with chart icon
export function VisualizeChartButton({ pythonResults, onVisualize, className = '' }: VisualizeButtonProps) {
  if (!shouldShowVisualizeButton(pythonResults)) {
    return null
  }

  return (
    <Button 
      onClick={onVisualize}
      variant="outline"
      size="sm"
      className={`inline-flex items-center gap-2 text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200 ${className}`}
    >
      <BarChart3 className="h-4 w-4" />
      Chart View
    </Button>
  )
}