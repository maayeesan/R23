'use client'

import { useState, useRef, useEffect } from 'react'

interface ResizablePanelProps {
  children: React.ReactNode
  initialWidth?: number
  minWidth?: number
  maxWidth?: number
  onResize?: (width: number) => void
}

export function ResizablePanel({
  children,
  initialWidth = 384,
  minWidth = 256,
  maxWidth = 800,
  onResize
}: ResizablePanelProps) {
  const [width, setWidth] = useState(initialWidth)
  const [isResizing, setIsResizing] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const startXRef = useRef(0)
  const startWidthRef = useRef(0)

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsResizing(true)
    startXRef.current = e.clientX
    startWidthRef.current = width
  }

  const resize = (e: MouseEvent) => {
    if (!isResizing) return
    
    const diff = startXRef.current - e.clientX
    const newWidth = Math.max(minWidth, Math.min(maxWidth, startWidthRef.current + diff))
    
    setWidth(newWidth)
    if (onResize) onResize(newWidth)
  }

  const stopResizing = () => {
    setIsResizing(false)
  }

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', resize)
      document.addEventListener('mouseup', stopResizing)
      
      // Add visual feedback during resizing
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
    }

    return () => {
      document.removeEventListener('mousemove', resize)
      document.removeEventListener('mouseup', stopResizing)
      
      // Reset styles
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isResizing])

  return (
    <div 
      ref={panelRef}
      className="h-full flex relative"
      style={{ width: `${width}px` }}
    >
      {/* Resize Handle */}
      <div
        className="absolute left-0 top-0 h-full w-2 cursor-col-resize z-10 flex items-center justify-center hover:bg-blue-200 transition-colors"
        onMouseDown={startResizing}
      >
        <div className="h-10 w-1 bg-gray-400 rounded-full opacity-70 hover:opacity-100 transition-opacity"></div>
      </div>
      
      {/* Panel Content */}
      <div className="h-full flex-1 ml-2">
        {children}
      </div>
    </div>
  )
}