'use client'

import { Button } from '@/components/ui/button'
import ChatScrollingTest from './test_chat_scrolling_fix'
import { useRouter } from 'next/navigation'

export default function ChatScrollingTestPage() {
  const router = useRouter()
  
  const handleGoBack = () => {
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="p-4">
        <Button onClick={handleGoBack} variant="outline" size="sm">
          ← Back to Main Interface
        </Button>
      </div>
      <ChatScrollingTest />
    </div>
  )
}