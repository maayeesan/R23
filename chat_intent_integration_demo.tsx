/**
 * Demo: How to integrate intent detection into the chat panel
 * This shows the modified logic for handling chat messages with intent detection
 */

import { apiClient } from '@/lib/api'
import { toast } from 'sonner'

// Modified sendMessage function with intent detection
const sendMessageWithIntent = async (
  inputMessage: string,
  selectedFile: any,
  selectedModel: string,
  isModelReady: boolean,
  setMessages: React.Dispatch<React.SetStateAction<any[]>>,
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>,
  scrollToBottomImmediate: () => void
) => {
  if (!inputMessage.trim()) return

  if (!selectedFile) {
    toast.error('Please select a file to analyze first')
    return
  }

  if (!isModelReady) {
    toast.error('AI model is not ready. Please setup and select a model first.')
    return
  }

  const userMessage = {
    id: Date.now().toString(),
    type: 'user' as const,
    content: inputMessage,
    timestamp: new Date(),
    fileContext: selectedFile.name
  }

  // Add user message to chat
  setMessages(prev => [...prev, userMessage])
  setIsLoading(true)
  scrollToBottomImmediate()

  try {
    // Prepare data context for intent detection
    const columns = selectedFile.data.length > 0 ? Object.keys(selectedFile.data[0]) : []
    const sampleData = selectedFile.data.slice(0, 3)
    
    const dataContext = {
      columns,
      sampleData,
      rowCount: selectedFile.data.length
    }

    // NEW: Call the intent detection endpoint instead of directly calling AI
    const intentResponse = await apiClient.processChatMessage({
      message: inputMessage,
      dataset_id: selectedFile.dataset_id,
      data_context: dataContext
    })

    // Handle response based on intent type
    switch (intentResponse.intent) {
      case 'clarification':
        // Show clarification response
        const clarificationMessage = {
          id: (Date.now() + 1).toString(),
          type: 'assistant' as const,
          content: intentResponse.response,
          timestamp: new Date(),
          fileContext: selectedFile.name
        }
        setMessages(prev => [...prev, clarificationMessage])
        break

      case 'conversation':
        // Show conversational response
        const conversationMessage = {
          id: (Date.now() + 1).toString(),
          type: 'assistant' as const,
          content: intentResponse.response,
          timestamp: new Date(),
          fileContext: selectedFile.name
        }
        setMessages(prev => [...prev, conversationMessage])
        break

      case 'analysis':
        // Show analysis with code
        const analysisMessage = {
          id: (Date.now() + 1).toString(),
          type: 'assistant' as const,
          content: `${intentResponse.response}

\`\`\`python
${intentResponse.code}
\`\`\``,
          timestamp: new Date(),
          fileContext: selectedFile.name
        }
        setMessages(prev => [...prev, analysisMessage])
        break

      case 'visualization':
        // Show visualization with code
        const vizMessage = {
          id: (Date.now() + 1).toString(),
          type: 'assistant' as const,
          content: `${intentResponse.response}

\`\`\`python
${intentResponse.code}
\`\`\``,
          timestamp: new Date(),
          fileContext: selectedFile.name
        }
        setMessages(prev => [...prev, vizMessage])
        break

      default:
        // Fallback to existing AI service
        // ... existing logic from the original sendMessage function
        break
    }

    scrollToBottomImmediate()
  } catch (error) {
    toast.error('Failed to process message. Please try again.')
    console.error('Chat error:', error)
    
    const errorMessage = {
      id: (Date.now() + 1).toString(),
      type: 'assistant' as const,
      content: `I apologize, but I encountered an error: ${error}. Please try again.`,
      timestamp: new Date(),
      fileContext: selectedFile.name
    }
    
    setMessages(prev => [...prev, errorMessage])
  } finally {
    setIsLoading(false)
  }
}

export { sendMessageWithIntent }