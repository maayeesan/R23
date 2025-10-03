'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Brain, ChevronDown, Settings, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'

interface GeminiModel {
  id: string
  name: string
  description: string
  recommended?: boolean
}

interface GeminiModelSelectorProps {
  className?: string
  onModelChange?: (modelId: string) => void
}

const GEMINI_MODELS: GeminiModel[] = [
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: 'Best price-performance balance',
    recommended: true
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    description: 'Most capable reasoning model'
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash-Lite',
    description: 'Ultra fast and cost-efficient'
  },
  {
    id: 'gemini-2.0-flash',
    name: 'Gemini 2.0 Flash',
    description: 'Previous generation model'
  }
]

export function GeminiModelSelector({ className, onModelChange }: GeminiModelSelectorProps) {
  const [selectedModel, setSelectedModel] = useState<string>('gemini-2.5-flash')
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    // Load selected model from localStorage
    if (typeof window !== 'undefined') {
      const storedModel = localStorage.getItem('selected_gemini_model')
      if (storedModel) {
        setSelectedModel(storedModel)
      }
    }
  }, [])

  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId)
    
    // Save to localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('selected_gemini_model', modelId)
    }
    
    // Notify parent component
    if (onModelChange) {
      onModelChange(modelId)
    }
    
    const selectedModelInfo = GEMINI_MODELS.find(m => m.id === modelId)
    toast.success(`Switched to ${selectedModelInfo?.name || modelId}`)
  }

  const getCurrentModel = () => {
    return GEMINI_MODELS.find(m => m.id === selectedModel) || GEMINI_MODELS[0]
  }

  const currentModel = getCurrentModel()
  const getDisplayName = (model: GeminiModel) => {
    // Extract version number for compact display
    if (model.id.includes('2.5-flash-lite')) return '2.5 Lite'
    if (model.id.includes('2.5-flash')) return '2.5 Flash'
    if (model.id.includes('2.5-pro')) return '2.5 Pro'
    if (model.id.includes('2.0-flash')) return '2.0 Flash'
    return model.name
  }

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <Select value={selectedModel} onValueChange={handleModelChange} open={isOpen} onOpenChange={setIsOpen}>
        <SelectTrigger className="border-none bg-transparent h-auto p-0 hover:bg-accent rounded text-sm [&>svg]:h-3 [&>svg]:w-3">
          <div className="flex items-center gap-1 px-1 py-0.5">
            <Brain className="h-3 w-3" />
            <span className="text-sm">{getDisplayName(currentModel)}</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </div>
        </SelectTrigger>
        <SelectContent align="start" className="min-w-[280px]">
          <div className="px-2 py-1 text-xs font-semibold text-muted-foreground border-b border-border mb-1">
            Google Gemini Models
          </div>
          {GEMINI_MODELS.map((model) => (
            <SelectItem key={model.id} value={model.id} className="cursor-pointer">
              <div className="flex items-center justify-between w-full">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full" />
                    <span className="text-sm font-medium">{model.name}</span>
                    {model.recommended && (
                      <Badge variant="secondary" className="text-xs">Recommended</Badge>
                    )}
                    {selectedModel === model.id && (
                      <CheckCircle className="h-3 w-3 text-green-600" />
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground ml-4 mt-0.5">
                    {model.description}
                  </div>
                </div>
              </div>
            </SelectItem>
          ))}
          
          <div className="border-t border-border mt-2 pt-2">
            <div className="px-2 py-1 text-xs text-muted-foreground">
              💡 Models are automatically updated to use the latest Google AI API
            </div>
          </div>
        </SelectContent>
      </Select>
    </div>
  )
}