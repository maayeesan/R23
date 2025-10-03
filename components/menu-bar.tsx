'use client'

import { useState } from 'react'
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
  MenubarShortcut,
} from "@/components/ui/menubar"
import { 
  FileText, 
  Settings, 
  Monitor,
  Puzzle,
  Calculator,
  Info
} from 'lucide-react'

interface MenuBarProps {
  onPluginManagerOpen: () => void
  onAboutOpen: () => void
}

export function MenuBar({ onPluginManagerOpen, onAboutOpen }: MenuBarProps) {
  const handleViewAction = (action: string) => {
    // TODO: Implement view actions
    console.log(`View action: ${action}`)
  }

  return (
    <div className="w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <Menubar className="border-none bg-transparent px-2 py-1">
        {/* Menu bar is now empty - all functionality moved to sidebar settings */}
      </Menubar>
    </div>
  )
}