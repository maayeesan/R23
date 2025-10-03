'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Brain, Settings, Monitor, Cpu, HardDrive, Zap, CheckCircle, Download, RefreshCw, Info, Circle } from 'lucide-react'
import { toast } from 'sonner'
import { ollamaClient, HardwareInfo, ModelInfo } from '@/lib/ollama-client'
import { ManualModelDownload } from '@/components/manual-model-download'
import { OllamaDiagnostic } from '@/components/ollama-diagnostic'

interface StatusBarModelSelectorProps {
  selectedModel: string
  onModelChange: (model: string) => void
  className?: string
}

export function StatusBarModelSelector({ selectedModel, onModelChange, className }: StatusBarModelSelectorProps) {
  const [hardware, setHardware] = useState<HardwareInfo | null>(null)
  const [modelRecommendations, setModelRecommendations] = useState<ModelInfo[]>([])
  const [installedModels, setInstalledModels] = useState<string[]>([])
  const [isOllamaRunning, setIsOllamaRunning] = useState(false)
  const [isDownloading, setIsDownloading] = useState<string | null>(null)
  const [downloadProgress, setDownloadProgress] = useState(0)
  const [isSetupOpen, setIsSetupOpen] = useState(false)

  useEffect(() => {
    initializeOllama()
  }, [])

  const initializeOllama = async () => {
    try {
      // Check if we're in a Tauri environment
      if (!ollamaClient.isTauriAvailable()) {
        const browserHardware: HardwareInfo = {
          total_memory_gb: 8.0,
          available_memory_gb: 6.0,
          cpu_count: 4,
          recommended_model: 'gemini-2.5-flash',
          can_run_7b: false,
          can_run_mini: false,
          os: 'Browser'
        }
        setHardware(browserHardware)
        return
      }
      
      // Get hardware info
      const hwInfo = await ollamaClient.getHardwareInfo()
      setHardware(hwInfo)
      
      // Get model recommendations
      const recommendations = await ollamaClient.getModelRecommendations()
      setModelRecommendations(recommendations)
      
      // Check Ollama status
      const status = await ollamaClient.checkStatus()
      setIsOllamaRunning(status)
      
      if (status) {
        // Get installed models
        const models = await ollamaClient.listInstalledModels()
        setInstalledModels(models)
      }
      
    } catch (error) {
      console.error('Failed to initialize Ollama:', error)
    }
  }

  const handleStartOllama = async () => {
    try {
      toast.info('Starting Ollama service...')
      await ollamaClient.startOllama()
      
      setTimeout(async () => {
        const status = await ollamaClient.checkStatus()
        setIsOllamaRunning(status)
        
        if (status) {
          toast.success('Ollama started successfully!')
          await refreshModels()
        } else {
          toast.error('Failed to start Ollama. Please install Ollama first.')
        }
      }, 3000)
      
    } catch (error) {
      console.error('Failed to start Ollama:', error)
      toast.error(`Failed to start Ollama: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const refreshModels = async () => {
    try {
      const models = await ollamaClient.listInstalledModels()
      setInstalledModels(models)
    } catch (error) {
      console.error('Failed to refresh models:', error)
    }
  }

  const handleDownloadModel = async (modelName: string) => {
    try {
      setIsDownloading(modelName)
      setDownloadProgress(0)
      
      // Simulate progress updates since the actual API doesn't provide them
      const progressInterval = setInterval(() => {
        setDownloadProgress(prev => Math.min(prev + 10, 90))
      }, 500)
      
      await ollamaClient.downloadModel(modelName)
      
      clearInterval(progressInterval)
      setDownloadProgress(100)
      
      toast.success(`Model ${modelName} downloaded successfully!`)
      await refreshModels()
      
    } catch (error) {
      console.error('Failed to download model:', error)
      toast.error(`Failed to download ${modelName}: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setIsDownloading(null)
      setDownloadProgress(0)
    }
  }

  const getModelDisplayName = (model: string) => {
    // Handle new Gemini model names
    if (model === 'gemini-2.5-flash') return 'Gemini 2.5'
    if (model === 'gemini-2.5-pro') return 'Gemini Pro'
    if (model === 'gemini-2.5-flash-lite') return 'Gemini Lite'
    if (model === 'gemini-2.0-flash') return 'Gemini 2.0'
    return model.split(':')[0] || model
  }

  const getModelStatus = (modelName: string) => {
    if (isDownloading === modelName) return 'downloading'
    if (installedModels.some(m => m.includes(modelName.split(':')[0]))) return 'installed'
    return 'available'
  }

  const canRunModel = (model: ModelInfo) => {
    if (!hardware) return false
    return hardware.total_memory_gb >= model.recommended_ram_gb
  }

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {/* Model Dropdown */}
      <Select value={selectedModel} onValueChange={onModelChange}>
        <SelectTrigger className="border-none bg-transparent h-auto p-0 hover:bg-accent rounded text-sm">
          <div className="flex items-center gap-1 px-1 py-0.5">
            <Brain className="h-3 w-3" />
            <span className="text-sm">{getModelDisplayName(selectedModel)}</span>
            <Circle className="h-2 w-2 fill-current" />
          </div>
        </SelectTrigger>
        <SelectContent>
          {/* Local Models Section */}
          {installedModels.length > 0 && (
            <>
              <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">Local Models</div>
              {installedModels.map((model) => (
                <SelectItem key={model} value={model}>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full" />
                    <span className="text-sm">{model}</span>
                    {hardware?.recommended_model === model && (
                      <Badge variant="secondary" className="text-xs">Recommended</Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
              <div className="border-t my-1" />
            </>
          )}
          
          {/* Cloud Models Section */}
          <div className="px-2 py-1 text-xs font-semibold text-muted-foreground">Cloud Models</div>
          <SelectItem value="gemini-2.5-flash">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <span className="text-sm">Gemini 2.5 Flash</span>
              <Badge variant="outline" className="text-xs">Recommended</Badge>
            </div>
          </SelectItem>
          <SelectItem value="gemini-2.5-pro">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full" />
              <span className="text-sm">Gemini 2.5 Pro</span>
              <Badge variant="outline" className="text-xs">Advanced</Badge>
            </div>
          </SelectItem>
          <SelectItem value="gemini-2.5-flash-lite">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full" />
              <span className="text-sm">Gemini 2.5 Lite</span>
              <Badge variant="outline" className="text-xs">Fast</Badge>
            </div>
          </SelectItem>
          <SelectItem value="gemini-2.0-flash">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-300 rounded-full" />
              <span className="text-sm">Gemini 2.0 Flash</span>
              <Badge variant="outline" className="text-xs">Legacy</Badge>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      {/* Setup Dialog */}
      <Dialog open={isSetupOpen} onOpenChange={setIsSetupOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm" className="h-auto p-0 hover:bg-accent rounded border-none bg-transparent">
            <div className="flex items-center gap-1 px-1 py-0.5">
              <Settings className="h-3 w-3" />
              <span className="text-sm">Setup</span>
            </div>
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>AI Model Setup</DialogTitle>
            <DialogDescription>
              Configure local AI models for medical data analysis
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Hardware Info */}
            {hardware && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Monitor className="h-4 w-4" />
                    System Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <HardDrive className="h-4 w-4 text-muted-foreground" />
                      <span>RAM: {hardware.total_memory_gb.toFixed(1)} GB</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-muted-foreground" />
                      <span>CPU Cores: {hardware.cpu_count}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-muted-foreground" />
                      <span>OS: {hardware.os}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span>Recommended: {hardware.recommended_model}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Ollama Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Ollama Service</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isOllamaRunning ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span className="text-sm">
                      Status: {isOllamaRunning ? 'Running' : 'Not Running'}
                    </span>
                  </div>
                  {!isOllamaRunning && (
                    <Button size="sm" onClick={handleStartOllama}>
                      Start Ollama
                    </Button>
                  )}
                </div>
                {!isOllamaRunning && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Ollama is required for local AI models. Please install from{' '}
                    <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      ollama.ai
                    </a>
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Model Selection */}
            {isOllamaRunning && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium">Available Models</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={refreshModels}
                    className="flex items-center gap-1"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh
                  </Button>
                </div>
                {modelRecommendations.map((model) => {
                  const status = getModelStatus(model.name)
                  const canRun = canRunModel(model)
                  
                  return (
                    <Card key={model.name} className={!canRun ? 'opacity-50' : ''}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <h5 className="font-medium">{model.name}</h5>
                              {model.is_medical && (
                                <Badge variant="secondary" className="text-xs">Medical</Badge>
                              )}
                              {hardware?.recommended_model === model.name && (
                                <Badge variant="default" className="text-xs">Recommended</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{model.description}</p>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>Size: {model.size_gb} GB</span>
                              <span>RAM Required: {model.recommended_ram_gb} GB</span>
                            </div>
                            {!canRun && (
                              <p className="text-xs text-red-500">
                                Requires {model.recommended_ram_gb} GB RAM (you have {hardware?.total_memory_gb.toFixed(1)} GB)
                              </p>
                            )}
                          </div>
                          
                          <div className="flex flex-col items-end gap-2">
                            {status === 'installed' && (
                              <Badge variant="default" className="text-xs">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Installed
                              </Badge>
                            )}
                            
                            {status === 'downloading' && (
                              <div className="space-y-1">
                                <Badge variant="secondary" className="text-xs">Downloading...</Badge>
                                <Progress value={downloadProgress} className="w-20 h-2" />
                              </div>
                            )}
                            
                            {status === 'available' && canRun && (
                              <Button
                                size="sm"
                                onClick={() => handleDownloadModel(model.name)}
                                disabled={isDownloading !== null}
                                className="flex items-center gap-1"
                              >
                                <Download className="h-3 w-3" />
                                Download
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
            
            {/* Manual Download and Diagnostic Options */}
            <div className="flex gap-2 pt-4 border-t">
              <ManualModelDownload onModelDownloaded={refreshModels} />
              <OllamaDiagnostic />
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open('https://ollama.com', '_blank')}
                className="flex items-center gap-1"
              >
                <Info className="h-3 w-3" />
                Ollama Docs
              </Button>
            </div>
            
            {/* Instructions */}
            <div className="pt-4">
              <p className="text-sm text-muted-foreground">
                Local models provide privacy and work offline. Cloud models require internet but offer more capabilities.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}