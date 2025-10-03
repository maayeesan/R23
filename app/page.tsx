'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { DataPanel } from '@/components/data-panel'
import { ChatPanel } from '@/components/chat-panel'
import { StatusBar } from '@/components/status-bar'
import { VisualizationPanel } from '@/components/visualization-panel'
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable'
import { Toaster } from 'sonner'
import type { ImperativePanelHandle } from 'react-resizable-panels'

// Mock types for the components
interface UploadedFile {
  id: string
  name: string
  type: string
  size: number
  data: any[]
  uploadedAt: Date
}

export default function HomePage() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [selectedFile, setSelectedFile] = useState<UploadedFile | null>(null)
  const [isDataPanelCollapsed, setIsDataPanelCollapsed] = useState(false)
  const [isVisualizationPanelOpen, setIsVisualizationPanelOpen] = useState(true)
  const [isVisualizationPanelCollapsed, setIsVisualizationPanelCollapsed] = useState(false)
  const [isBackendReady, setIsBackendReady] = useState(false)
  const [currentChatId, setCurrentChatId] = useState('default-chat')
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash')
  const [isModelReady, setIsModelReady] = useState(false)
  const [performanceMetrics, setPerformanceMetrics] = useState({
    messages: 0,
    visibleMessages: 0,
    memoryUsage: 0
  })
  const [showPerformanceMetrics, setShowPerformanceMetrics] = useState(false)
  
  // Refs for imperative panel control
  const dataPanelRef = useRef<ImperativePanelHandle>(null)
  const visualizationPanelRef = useRef<ImperativePanelHandle>(null)

  // Mock backend initialization
  useEffect(() => {
    setTimeout(() => {
      setIsBackendReady(true)
    }, 1000)
  }, [])

  const handleToggleDataPanel = useCallback(() => {
    if (dataPanelRef.current) {
      if (isDataPanelCollapsed) {
        dataPanelRef.current.expand()
      } else {
        dataPanelRef.current.collapse()
      }
    }
  }, [isDataPanelCollapsed])

  const handleToggleVisualizationPanel = useCallback(() => {
    setIsVisualizationPanelOpen(prev => !prev)
  }, [])

  const handleCollapseVisualizationPanel = useCallback(() => {
    if (visualizationPanelRef.current) {
      if (isVisualizationPanelCollapsed) {
        visualizationPanelRef.current.expand()
      } else {
        visualizationPanelRef.current.collapse()
      }
    }
  }, [isVisualizationPanelCollapsed])

  const handleShowDataView = useCallback((file: UploadedFile) => {
    console.log('Show data view for file:', file.name)
  }, [])

  const handlePluginManagerOpen = useCallback(() => {
    console.log('Open plugin manager')
  }, [])

  const handleAboutOpen = useCallback(() => {
    console.log('Open about dialog')
  }, [])

  const handleModelChange = useCallback((model: string) => {
    setSelectedModel(model)
  }, [])

  const handleModelReady = useCallback((ready: boolean) => {
    setIsModelReady(ready)
  }, [])

  const handlePerformanceToggle = useCallback(() => {
    setShowPerformanceMetrics(prev => !prev)
  }, [])

  const handlePerformanceUpdate = useCallback((metrics: { messages: number; visibleMessages: number; memoryUsage: number }) => {
    setPerformanceMetrics(metrics)
  }, [])

  return (
    <div className="h-screen flex flex-col">
      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel 
          ref={dataPanelRef}
          defaultSize={25} 
          minSize={15}
          maxSize={30}
          collapsedSize={3}
          collapsible={true}
          onCollapse={() => setIsDataPanelCollapsed(true)}
          onExpand={() => setIsDataPanelCollapsed(false)}
        >
          <DataPanel
            uploadedFiles={uploadedFiles}
            setUploadedFiles={setUploadedFiles}
            selectedFile={selectedFile}
            setSelectedFile={setSelectedFile}
            isCollapsed={isDataPanelCollapsed}
            onToggleCollapse={handleToggleDataPanel}
            onShowDataView={handleShowDataView}
            currentChatId={currentChatId}
            isBackendReady={isBackendReady}
            onPluginManagerOpen={handlePluginManagerOpen}
            onAboutOpen={handleAboutOpen}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={50} minSize={40}>
          <ChatPanel
            selectedFile={selectedFile}
            currentChatId={currentChatId}
            isBackendReady={isBackendReady}
            selectedModel={selectedModel}
            isModelReady={isModelReady}
            onPerformanceToggle={handlePerformanceToggle}
            showPerformanceMetrics={showPerformanceMetrics}
            onPerformanceUpdate={handlePerformanceUpdate}
            onToggleVisualizationPanel={handleToggleVisualizationPanel}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel 
          ref={visualizationPanelRef}
          defaultSize={25} 
          minSize={15}
          maxSize={35}
          collapsedSize={3}
          collapsible={true}
          onCollapse={() => setIsVisualizationPanelCollapsed(true)}
          onExpand={() => setIsVisualizationPanelCollapsed(false)}
        >
          <VisualizationPanel
            selectedFile={selectedFile}
            isPanelOpen={isVisualizationPanelOpen}
            isCollapsed={isVisualizationPanelCollapsed}
            onToggle={handleCollapseVisualizationPanel}
          />
        </ResizablePanel>
      </ResizablePanelGroup>
      
      <StatusBar
        isBackendReady={isBackendReady}
        isPythonReady={true}
        selectedFile={selectedFile}
        selectedModel={selectedModel}
        onModelChange={handleModelChange}
        onModelReady={handleModelReady}
        performanceMetrics={performanceMetrics}
        onTogglePerformance={handlePerformanceToggle}
        showPerformanceMetrics={showPerformanceMetrics}
        isModelReady={isModelReady}
      />
      
      <Toaster />
    </div>
  )
}