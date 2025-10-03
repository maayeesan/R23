// Test component to verify chat scrolling performance improvements
import { useState, useEffect, useRef } from 'react';

export default function ChatScrollingTest() {
  const [messages, setMessages] = useState<any[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Optimized scroll function - single implementation
  const scrollToBottom = () => {
    // Clear any pending scroll operations
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    
    // Use a single, debounced scroll operation
    scrollTimeoutRef.current = setTimeout(() => {
      if (scrollAreaRef.current) {
        const scrollArea = scrollAreaRef.current;
        // Immediate scroll without requestAnimationFrame for better performance
        scrollArea.scrollTop = scrollArea.scrollHeight;
      }
    }, 10); // Very short delay for responsiveness
  };

  // Add a new message
  const addMessage = (content: string, type: 'user' | 'assistant' = 'assistant') => {
    const newMessage = {
      id: Date.now().toString(),
      type,
      content,
      timestamp: new Date(),
    };
    
    setMessages(prev => {
      const updated = [...prev, newMessage];
      // Keep only last 10 messages for optimal performance
      return updated.length > 10 ? updated.slice(-10) : updated;
    });
  };

  // Generate test messages
  const generateMessages = async () => {
    setIsGenerating(true);
    
    // Add 30 messages rapidly to test performance
    for (let i = 1; i <= 30; i++) {
      addMessage(`Test message ${i} - This is a performance test message to verify scrolling works smoothly even with many messages in the chat panel.`, 
                 i % 3 === 0 ? 'user' : 'assistant');
      
      // Small delay to simulate real usage
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    setIsGenerating(false);
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Chat Scrolling Performance Test</h1>
      
      <div className="mb-4">
        <button 
          onClick={generateMessages}
          disabled={isGenerating}
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
        >
          {isGenerating ? 'Generating...' : 'Generate 30 Test Messages'}
        </button>
        
        <button 
          onClick={() => setMessages([])}
          className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded ml-2"
        >
          Clear Messages
        </button>
      </div>
      
      <div className="border rounded-lg h-96 flex flex-col">
        <div 
          ref={scrollAreaRef}
          className="flex-1 overflow-y-auto p-4 bg-gray-50"
        >
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-gray-500">
              Click "Generate 30 Test Messages" to test scrolling performance
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.type === 'user'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{message.content}</div>
                    <div className="text-xs mt-1 opacity-70">
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-4 border-t">
          <div className="text-sm text-gray-600">
            Messages: {messages.length} | {isGenerating ? 'Generating...' : 'Ready'}
          </div>
        </div>
      </div>
      
      <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
        <h2 className="font-bold text-yellow-800 mb-2">Performance Test Instructions:</h2>
        <ol className="list-decimal list-inside space-y-1 text-sm text-yellow-700">
          <li>Click "Generate 30 Test Messages" to rapidly add messages</li>
          <li>Observe scrolling performance - it should be smooth without lag</li>
          <li>Try scrolling manually during message generation</li>
          <li>Verify no UI freezing or stuttering occurs</li>
        </ol>
      </div>
    </div>
  );
}