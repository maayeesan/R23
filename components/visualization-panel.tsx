'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { X, BarChart3, Send, Bot, User, MessageSquare, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataVisualizations } from '@/components/data-visualizations'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { useVisualization } from '@/contexts/visualization-context'
import { toast } from 'sonner'

interface VisualizationPanelProps {
  selectedFile: any | null
  isPanelOpen: boolean
  isCollapsed?: boolean
  onToggle: () => void
}

interface VizMessage {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export function VisualizationPanel({ selectedFile, isPanelOpen, isCollapsed = false, onToggle }: VisualizationPanelProps) {
  const [activeTab, setActiveTab] = useState('charts')
  const [vizMessages, setVizMessages] = useState<VizMessage[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const { pythonOutput } = useVisualization()

  // Auto scroll to bottom when new messages are added
  const scrollToBottom = useCallback(() => {
    if (scrollAreaRef.current) {
      const scrollArea = scrollAreaRef.current
      requestAnimationFrame(() => {
        scrollArea.scrollTop = scrollArea.scrollHeight
      })
    }
  }, [])

  // Initialize welcome message when file is selected
  useEffect(() => {
    if (selectedFile && vizMessages.length === 0) {
      const welcomeMessage: VizMessage = {
        id: Date.now().toString(),
        type: 'assistant',
        content: `I can help you create visualizations from "${selectedFile.name}". Ask me to create charts like:

• "Show me a bar chart of categories"
• "Create a scatter plot of age vs BMI" 
• "Generate a box plot by treatment group"
• "Make a histogram of blood pressure values"

What visualization would you like to see?`,
        timestamp: new Date()
      }
      setVizMessages([welcomeMessage])
    }
  }, [selectedFile, vizMessages.length])

  // Scroll when messages change
  useEffect(() => {
    scrollToBottom()
  }, [vizMessages, scrollToBottom])

  const sendVisualizationRequest = useCallback(async () => {
    if (!inputMessage.trim() || isLoading) return

    if (!selectedFile) {
      toast.error('Please select a file first')
      return
    }

    const userMessage: VizMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    }

    const currentInput = inputMessage
    setInputMessage('')
    setVizMessages(prev => [...prev, userMessage])
    setIsLoading(true)

    try {
      // For now, provide a simple response
      // In a real implementation, this would generate visualization code
      setTimeout(() => {
        const assistantMessage: VizMessage = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: `I'll help you create a visualization for: "${currentInput}"

Based on your data from ${selectedFile.name}, I suggest switching to the Charts tab to see the available visualizations, or use the main chat panel to generate custom analysis code.

Would you like me to suggest the best chart type for your specific data?`,
          timestamp: new Date()
        }
        setVizMessages(prev => [...prev, assistantMessage])
        setIsLoading(false)
      }, 1000)
    } catch (error) {
      toast.error('Failed to process visualization request')
      setIsLoading(false)
    }
  }, [inputMessage, isLoading, selectedFile])

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendVisualizationRequest()
    }
  }, [sendVisualizationRequest])

  // When the panel is collapsed, we don't want to render the full content
  if (isCollapsed) {
    return (
      <div className="h-full flex items-center justify-center bg-card border-l">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onToggle} 
          className="w-8 h-8 p-0" 
          title="Expand panel"
        >
          <Menu className="h-4 w-4 rotate-90" />
        </Button>
      </div>
    )
  }

  if (!isPanelOpen) return null

  return (
    <div className="h-full flex flex-col bg-card border-l-0">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Visualizations</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={onToggle} className="w-8 h-8 p-0" title="Collapse panel">
          <Menu className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-hidden">
        {selectedFile ? (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <div className="border-b border-border px-4 py-2">
              <TabsList>
                <TabsTrigger value="chat" className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Chat
                </TabsTrigger>
                <TabsTrigger value="charts" className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Charts
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-y-auto">
              <TabsContent value="chat" className="h-full m-0">
                <div className="h-full flex flex-col">
                  <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
                    <div className="space-y-4">
                      {vizMessages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex gap-3 w-full ${
                            message.type === 'user' ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div className={`w-full max-w-[80%] ${
                            message.type === 'user' ? 'order-2' : ''
                          }`}>
                            <div
                              className={`rounded-lg p-3 ${
                                message.type === 'user'
                                  ? 'bg-primary text-primary-foreground ml-auto'
                                  : 'bg-muted'
                              }`}
                            >
                              <div className="whitespace-pre-wrap text-sm">
                                {message.content}
                              </div>
                              <div className={`text-xs mt-2 opacity-70 ${
                                message.type === 'user' ? 'text-right' : 'text-left'
                              }`}>
                                {message.timestamp.toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          <div className={`${
                            message.type === 'user' ? 'order-1' : 'order-2'
                          }`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              message.type === 'user' ? 'bg-primary' : 'bg-muted'
                            }`}>
                              {message.type === 'user' ? (
                                <User className="h-4 w-4 text-primary-foreground" />
                              ) : (
                                <Bot className="h-4 w-4" />
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      
                      {isLoading && (
                        <div className="flex gap-3 justify-start">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                            <Bot className="h-4 w-4" />
                          </div>
                          <div className="bg-muted rounded-lg p-3 max-w-[80%]">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                              <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                              <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                  
                  <div className="p-4 border-t">
                    <div className="flex gap-2">
                      <Textarea
                        placeholder="Ask for a specific visualization..."
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        className="min-h-[60px] resize-none flex-1"
                        disabled={isLoading}
                      />
                      <Button
                        onClick={sendVisualizationRequest}
                        disabled={!inputMessage.trim() || isLoading}
                        size="sm"
                        className="self-end"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="charts" className="h-full m-0">
                <div className="p-4 h-full overflow-y-auto">
                  <DataVisualizations 
                    data={selectedFile.data} 
                    fileName={selectedFile.name}
                    analysisResults={null}
                  />
                </div>
              </TabsContent>
            </div>
          </Tabs>
        ) : (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="text-center">
              <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
              <h3 className="text-lg font-medium mb-1">No Data Selected</h3>
              <p className="text-sm text-muted-foreground">
                Select a dataset from the left panel to view visualizations
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}