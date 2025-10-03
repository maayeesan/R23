'use client'

import { useState, useEffect } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { GeminiConfig } from '@/components/gemini-config'
import { GeminiModelSelector } from '@/components/gemini-model-selector'
import { StatusBarModelSelector } from '@/components/status-bar-model-selector'
import { ModelSelector } from '@/components/model-selector'
import { ThemeToggle, Theme } from '@/components/theme-toggle'
import {
  Wifi,
  WifiOff,
  Database,
  Brain,
  Settings,
  Circle,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react'

interface StatusBarProps {
  isBackendReady?: boolean
  isPythonReady?: boolean
  selectedFile?: any
  onThemeChange?: (theme: Theme) => void
  selectedModel?: string
  onModelChange?: (model: string) => void
  performanceMetrics?: {
    messages: number
    visibleMessages: number
    memoryUsage: number
  }
  onTogglePerformance?: () => void
  showPerformanceMetrics?: boolean
  isModelReady?: boolean
  onModelReady?: (ready: boolean) => void
}

export function StatusBar({ 
  isBackendReady = false, 
  isPythonReady = false, 
  selectedFile = null,
  onThemeChange,
  selectedModel = 'gemini-2.5-flash',
  onModelChange,
  performanceMetrics,
  onTogglePerformance,
  showPerformanceMetrics = false,
  isModelReady = false,
  onModelReady
}: StatusBarProps) {
  const [connectionStatus, setConnectionStatus] = useState({
    backend: false,
    python: false,
    gemini: false,
    duckdb: false
  })

  useEffect(() => {
    setConnectionStatus(prev => ({
      ...prev,
      backend: isBackendReady,
      python: isPythonReady
    }))
  }, [isBackendReady, isPythonReady])

  const StatusIndicator = ({ 
    isConnected, 
    label, 
    icon: Icon 
  }: { 
    isConnected: boolean, 
    label: string, 
    icon: any 
  }) => (
    <div className={`status-item`}>
      <Icon className="h-3 w-3 mr-1" />
      <span className="text-sm">{label}</span>
      <Circle className={`h-2 w-2 ml-1 fill-current ${
        isConnected ? 'text-green-400' : 'text-red-400'
      }`} />
    </div>
  )

  return (
    <div className="status-bar flex items-center justify-between">
      {/* Left side - Connection status */}
      <div className="flex items-center">
        <StatusIndicator 
          isConnected={connectionStatus.backend}
          label="Backend"
          icon={Database}
        />
        <StatusIndicator 
          isConnected={connectionStatus.python}
          label="Python"
          icon={Settings}
        />
        
        {/* Gemini AI - Clickable brain icon with model selector */}
        <div className="status-item">
          <GeminiConfig minimal={true} className="" />
        </div>
        
        {/* Gemini Model Selector */}
        <div className="status-item">
          <GeminiModelSelector className="" />
        </div>
        
        <StatusIndicator 
          isConnected={connectionStatus.duckdb}
          label="DuckDB"
          icon={Database}
        />
      </div>

      {/* Center - AI Model */}
      <div className="flex items-center gap-2">        
        {/* AI Model Selector */}
        {onModelChange && onModelReady && (
          <div className="status-item">
            <ModelSelector 
              selectedModel={selectedModel}
              onModelChange={onModelChange}
              onModelReady={onModelReady}
            />
          </div>
        )}
      </div>

      {/* Right side - Language, encoding, performance, theme toggle, etc. */}
      <div className="flex items-center">
        {/* Performance Metrics Toggle */}
        {onTogglePerformance && (
          <div className="status-item">
            <Button
              variant="ghost"
              size="sm"
              onClick={onTogglePerformance}
              className="text-xs h-auto p-0 hover:bg-accent rounded border-none bg-transparent"
              title="Toggle performance metrics"
            >
              <div className="flex items-center gap-1 px-1 py-0.5">
                <span className="text-sm">📈 Performance</span>
                {showPerformanceMetrics && performanceMetrics && (
                  <Badge variant="outline" className="ml-1 text-xs h-4">
                    {performanceMetrics.messages}msg
                  </Badge>
                )}
              </div>
            </Button>
          </div>
        )}
        
        <ThemeToggle onThemeChange={onThemeChange} />
        
        <div className="status-item">
          <CheckCircle className="h-3 w-3 mr-1 text-green-400" />
          <span className="text-sm">Nemo v1.0</span>
        </div>
      </div>
      
      {/* Performance Metrics Display - Only show when explicitly requested */}
      {showPerformanceMetrics && performanceMetrics && (
        <div className="fixed bottom-16 right-4 bg-card border border-border rounded-lg shadow-lg p-3 z-50 pointer-events-auto">
          <div className="text-xs font-medium mb-2 flex items-center justify-between">
            <span>Performance Metrics</span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onTogglePerformance}
              className="h-4 w-4 p-0 hover:bg-accent"
            >
              ×
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-1 text-xs">
            <div className="flex justify-between">
              <span>Messages:</span>
              <span className="font-mono">{performanceMetrics.messages}</span>
            </div>
            <div className="flex justify-between">
              <span>Visible:</span>
              <span className="font-mono">{performanceMetrics.visibleMessages}</span>
            </div>
            <div className="flex justify-between">
              <span>Memory:</span>
              <span className="font-mono">{performanceMetrics.memoryUsage}MB</span>
            </div>
          </div>
          {performanceMetrics.messages > 50 && (
            <div className="mt-2 text-xs text-orange-600">
              ⚠️ Large history - auto-cleanup active
            </div>
          )}
          {performanceMetrics.messages > 100 && (
            <div className="mt-1 text-xs text-red-600">
              🚨 Very large history - consider refresh
            </div>
          )}
        </div>
      )}
    </div>
  )
}