'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { 
  X, 
  Send, 
  Bot, 
  User, 
  BookOpen, 
  TrendingUp,
  Brain,
  HelpCircle,
  BarChart3,
  Activity
} from 'lucide-react'
import { MarkdownRenderer } from '@/components/markdown-renderer'
import { aiService } from '@/lib/ai-service'

interface StatisticalMessage {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface StatisticalResult {
  id: string
  type: string
  data: any
  timestamp: number
  rawOutput?: string
  chartType?: string
}

interface StatisticalSidebarProps {
  isOpen: boolean
  onClose: () => void
  result: StatisticalResult | null
}

export function StatisticalSidebar({ isOpen, onClose, result }: StatisticalSidebarProps) {
  const [messages, setMessages] = useState<StatisticalMessage[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [contextId, setContextId] = useState<string>('')
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Create isolated context for each result
  useEffect(() => {
    if (result && isOpen) {
      const newContextId = `statistical_context_${result.id}_${Date.now()}`
      setContextId(newContextId)
      
      console.log('🔒 Creating isolated context:', newContextId)
      console.log('📊 Result data:', { id: result.id, type: result.type, chartType: result.chartType })
      
      // Reset messages for new context with welcome message
      setMessages([{
        id: 'welcome',
        type: 'assistant',
        content: generateWelcomeMessage(result),
        timestamp: new Date()
      }])
    }
  }, [result, isOpen])

  const generateWelcomeMessage = (result: StatisticalResult): string => {
    const analysisType = detectAnalysisType(result)
    const keyInsights = generateKeyInsights(result)
    
    return `## 📊 Statistical Context Assistant

**Analysis Detected:** ${analysisType}

I can help you understand:
• **Interpretation:** What do these results mean?
• **Assumptions:** Are the test assumptions met?
• **Clinical Significance:** What does this mean for patients?
• **Next Steps:** What analyses should you do next?

${keyInsights}

**Quick Questions You Can Ask:**
• "What does this result mean in simple terms?"
• "Is this result clinically significant?"
• "How should I interpret these findings?"
• "What are the next steps for analysis?"

**Ask me anything about your specific results!** 👇`
  }

  const detectAnalysisType = (result: StatisticalResult): string => {
    if (!result.rawOutput) return 'Statistical Analysis'
    
    const output = result.rawOutput.toLowerCase()
    
    if (output.includes('t-test') || output.includes('ttest')) return 'T-Test Analysis'
    if (output.includes('correlation') || output.includes('corr')) return 'Correlation Analysis'
    if (output.includes('regression')) return 'Regression Analysis'
    if (output.includes('anova')) return 'ANOVA Analysis'
    if (output.includes('chi-square') || output.includes('chi2')) return 'Chi-Square Analysis'
    if (output.includes('blood pressure') || output.includes('systolic') || output.includes('diastolic')) return 'Blood Pressure Analysis'
    
    return 'Statistical Analysis'
  }

  const generateKeyInsights = (result: StatisticalResult): string => {
    if (!result.rawOutput) return ''
    
    const output = result.rawOutput
    
    // Extract p-values
    const pValueMatch = output.match(/[Pp][- ]?[Vv]alue[:\s]*([0-9.e-]+)/i)
    const pValue = pValueMatch ? parseFloat(pValueMatch[1]) : null
    
    if (pValue !== null) {
      const significance = pValue < 0.05 ? 'Significant' : 'Non-significant'
      return `📊 **Key Insight:** ${significance} result (p = ${pValue.toFixed(4)})`
    }
    
    return ''
  }

  // Enhanced scroll function for the statistical sidebar
  const scrollToBottom = useCallback(() => {
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current)
    }
    
    scrollTimeoutRef.current = setTimeout(() => {
      if (scrollAreaRef.current) {
        const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
        if (scrollElement) {
          scrollElement.scrollTop = scrollElement.scrollHeight
        }
      }
    }, 100)
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const handleSendMessage = useCallback(async () => {
    if (!inputMessage.trim() || isLoading || !result) return

    const userMessage: StatisticalMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputMessage('')
    setIsLoading(true)

    try {
      console.log('🤖 Sending isolated context to AI:', {
        contextId,
        resultId: result.id,
        analysisType: detectAnalysisType(result),
        messageCount: messages.length
      })

      // Use AI service for intelligent statistical help
      const models = await aiService.getAvailableModels()
      const selectedModel = models.find(m => m.available)?.id || 'gemini-1.5-flash'
      
      // Build comprehensive context for AI
      const systemPrompt = `You are a Statistical Analysis Assistant helping a user understand their specific analysis results.

CONTEXT ISOLATION: You are working with an isolated context for result ID: ${result.id}
Analysis Type: ${detectAnalysisType(result)}
Context ID: ${contextId}

IMPORTANT RULES:
1. ONLY discuss THIS specific analysis result - do not reference other analyses
2. Base your responses ONLY on the provided result data and conversation history
3. Be conversational, helpful, and explain things in simple terms when asked
4. If asked about other results, politely redirect to this specific result
5. Always be specific about what the numbers and results mean for this particular analysis

RESULT DATA SUMMARY:
- Analysis Type: ${detectAnalysisType(result)}
- Chart Type: ${result.chartType || 'Not specified'}
- Has Output: ${result.rawOutput ? 'Yes' : 'No'}
- Contains Statistical Tests: ${result.rawOutput ? result.rawOutput.includes('p') || result.rawOutput.includes('P') : false}

CONVERSATION HISTORY:
${messages.slice(-3).map(msg => `${msg.type.toUpperCase()}: ${msg.content}`).join('\n')}

Respond naturally and helpfully to the user's question about THIS specific result.`

      const userPrompt = `CURRENT USER QUESTION: "${inputMessage}"

${result.rawOutput ? `ANALYSIS OUTPUT FOR THIS RESULT:
${result.rawOutput}

` : ''}Please help me understand this specific analysis result. ${inputMessage.toLowerCase().includes('simple') || inputMessage.toLowerCase().includes('explain') ? 'Please explain in simple, easy-to-understand terms.' : ''}`

      const aiResponse = await aiService.chat(selectedModel, [
        {
          role: 'user',
          content: `${systemPrompt}\n\n${userPrompt}`
        }
      ])
      
      const assistantMessage: StatisticalMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: aiResponse,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])
      setIsLoading(false)
      
    } catch (error) {
      console.error('🚨 Statistical AI Error:', error)
      
      // Fallback to enhanced local response if AI fails
      const fallbackResponse = generateEnhancedFallbackResponse(inputMessage, result)
      console.log('🔄 Using fallback response for:', inputMessage)
      
      const assistantMessage: StatisticalMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: fallbackResponse,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])
      setIsLoading(false)
    }
  }, [inputMessage, isLoading, result, contextId, messages])

  const generateEnhancedFallbackResponse = (query: string, result: StatisticalResult): string => {
    const lowerQuery = query.toLowerCase()
    const output = result.rawOutput || ''
    
    // For simple words or "thanks" - be natural and helpful
    if (lowerQuery.includes('simple') || lowerQuery.includes('thanks') || lowerQuery.includes('thank you')) {
      // Extract key values from the results
      const pValueMatch = output.match(/P-value:\s*([\d\.]+)/i)
      const tStatMatch = output.match(/T-statistic:\s*([\d\.\-]+)/i)
      const significantMatch = output.match(/Significant:\s*(Yes|No)/i)
      
      const pValue = pValueMatch ? parseFloat(pValueMatch[1]) : null
      const isSignificant = significantMatch ? significantMatch[1].toLowerCase() === 'yes' : false
      
      if (pValue !== null) {
        return `## 😊 In Simple Words:

**What happened in your study:**
You compared different groups to see if there's a real difference between them.

**Your p-value (${pValue}) means:**
${pValue < 0.05 ? 
  `✅ **There IS a significant difference!** The groups are truly different, not just by chance.` : 
  `❌ **No significant difference found.** The groups are basically the same - any differences you see are likely just random variation.`}

**In practical terms:**
${isSignificant ? 
  'This result suggests your treatment/intervention actually works!' : 
  'This result suggests your treatment doesn\'t have a meaningful effect.'}

**What this means for you:**
${isSignificant ? 
  'You found something important! Consider how big the effect is and whether it matters clinically.' : 
  'Don\'t worry - "no effect" is still a valid scientific finding. It tells you this approach probably isn\'t the answer.'}`
      }
    }
    
    // Generic helpful response
    return `## 🤔 I'm here to help!

**I can explain your results in several ways:**
• **Simple language** - What do these numbers actually mean?
• **Clinical context** - How does this apply to patients or practice?
• **Statistical interpretation** - What can you conclude scientifically?
• **Next steps** - What should you analyze next?

**Try asking me:**
• "Explain this in simple words"
• "Is this result clinically important?"
• "What should I do next?"
• "How do I report this finding?"

I'm designed to give you practical, straightforward answers about your specific results!`
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  if (!isOpen || !result) return null

  return (
    <div className="fixed inset-0 bg-black/20 z-50 flex">
      {/* Main content area (70%) */}
      <div className="flex-1" onClick={onClose} />
      
      {/* Sidebar (30%) */}
      <div className="w-[30%] min-w-[400px] bg-white border-l shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-4 border-b bg-blue-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                <Brain className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900">Statistical Assistant</h3>
                <p className="text-xs text-blue-600">Isolated Context Analysis</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Context Badge */}
          <div className="mt-3 flex gap-2">
            <Badge variant="outline" className="text-xs bg-white">
              <BarChart3 className="h-3 w-3 mr-1" />
              {detectAnalysisType(result)}
            </Badge>
            <Badge variant="outline" className="text-xs bg-white">
              <Activity className="h-3 w-3 mr-1" />
              Context: {contextId.slice(-8)}...
            </Badge>
          </div>
        </div>

        {/* Messages Area */}
        <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.type === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-lg p-3 ${
                    message.type === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <div className="overflow-hidden">
                    {message.type === 'assistant' ? (
                      <div className="prose prose-sm max-w-none">
                        <MarkdownRenderer content={message.content} />
                      </div>
                    ) : (
                      <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                    )}
                  </div>
                  <div
                    className={`text-xs mt-2 ${
                      message.type === 'user' ? 'text-blue-100' : 'text-gray-500'
                    }`}
                  >
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.type === 'user'
                      ? 'bg-blue-600 order-first'
                      : 'bg-gray-200'
                  }`}
                >
                  {message.type === 'user' ? (
                    <User className="h-3 w-3 text-white" />
                  ) : (
                    <Bot className="h-3 w-3 text-gray-600" />
                  )}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start gap-3">
                <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                  <Bot className="h-3 w-3 text-gray-600" />
                </div>
                <div className="bg-gray-100 text-gray-900 rounded-lg p-3 max-w-[85%]">
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span className="text-sm">Analyzing your question...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <Textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about these specific results..."
              className="flex-1 min-h-[60px] resize-none text-sm"
              disabled={isLoading}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isLoading}
              size="sm"
              className="px-3 h-[60px]"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          
          {/* Context Info */}
          <div className="mt-2 text-xs text-gray-500 flex justify-between">
            <span>Isolated Context for Result: {result.id.slice(0, 8)}...</span>
            <span>{messages.length - 1} messages</span>
          </div>
        </div>
      </div>
    </div>
  )
}