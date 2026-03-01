'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Sparkles,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutGrid,
  Pencil,
  Tag,
  DollarSign,
  BarChart3,
  MessageSquare,
} from 'lucide-react'

interface Conversation {
  id: string
  title: string
  messages: { id: string; role: 'user' | 'assistant'; content: string; timestamp: Date }[]
  createdAt: Date
}

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  conversations: Conversation[]
  activeConversationId: string
  onSelectConversation: (id: string) => void
  onNewChat: () => void
  onSendPrompt: (prompt: string) => void
}

const TOPIC_SHORTCUTS = [
  {
    label: 'Campaign Structure',
    icon: LayoutGrid,
    prompt: 'Help me build a complete campaign structure for my business following Meta 2025 best practices',
  },
  {
    label: 'Copy Generator',
    icon: Pencil,
    prompt: 'Generate ad copy variations by funnel temperature (cold/warm/hot)',
  },
  {
    label: 'Naming System',
    icon: Tag,
    prompt: 'Create standardized naming conventions for my campaigns, ad sets, and ads',
  },
  {
    label: 'Budget Planner',
    icon: DollarSign,
    prompt: 'Help me allocate my advertising budget across funnel stages',
  },
  {
    label: 'KPI Optimizer',
    icon: BarChart3,
    prompt: 'Analyze my KPI metrics and provide optimization recommendations',
  },
]

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onSendPrompt,
}: SidebarProps) {
  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-4 px-2 border-r-2 border-border bg-card h-full w-14 gap-3">
        <button onClick={onToggleCollapse} className="p-2 rounded-xl hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
          <PanelLeftOpen className="h-5 w-5" />
        </button>
        <div className="w-8 h-8 rounded-xl bg-accent/20 flex items-center justify-center">
          <Sparkles className="h-4 w-4 text-accent" />
        </div>
        <div className="h-px w-6 bg-border my-1" />
        <button onClick={onNewChat} className="p-2 rounded-xl hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
          <Plus className="h-5 w-5" />
        </button>
        {TOPIC_SHORTCUTS.map((t) => (
          <button key={t.label} onClick={() => onSendPrompt(t.prompt)} className="p-2 rounded-xl hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground" title={t.label}>
            <t.icon className="h-4 w-4" />
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col border-r-2 border-border bg-card h-full w-[280px]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b-2 border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-accent/20 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-accent" />
          </div>
          <span className="font-sans font-extrabold text-sm tracking-tight text-foreground">Meta Ads Manager Pro</span>
        </div>
        <button onClick={onToggleCollapse} className="p-1.5 rounded-xl hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat */}
      <div className="px-3 pt-3">
        <Button onClick={onNewChat} variant="outline" className="w-full justify-start gap-2 rounded-2xl border-2 border-border hover:border-accent/50 hover:bg-accent/10 transition-all font-semibold text-sm">
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>

      {/* Topics */}
      <div className="px-3 pt-4 pb-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">Quick Topics</p>
        <div className="flex flex-col gap-1">
          {TOPIC_SHORTCUTS.map((t) => (
            <button key={t.label} onClick={() => onSendPrompt(t.prompt)} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-all text-left">
              <t.icon className="h-4 w-4 flex-shrink-0 text-accent/70" />
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="h-px mx-3 bg-border" />

      {/* Conversations */}
      <div className="px-3 pt-3 pb-1">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">History</p>
      </div>
      <ScrollArea className="flex-1 px-3 pb-3">
        <div className="flex flex-col gap-1">
          {conversations.length === 0 && (
            <p className="text-xs text-muted-foreground px-3 py-4 text-center">No conversations yet</p>
          )}
          {conversations.map((conv) => {
            const firstMsg = conv.messages?.[0]?.content ?? 'New conversation'
            const preview = firstMsg.length > 40 ? firstMsg.slice(0, 40) + '...' : firstMsg
            const isActive = conv.id === activeConversationId
            return (
              <button key={conv.id} onClick={() => onSelectConversation(conv.id)} className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all ${isActive ? 'bg-accent/15 border-2 border-accent/30 text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary border-2 border-transparent'}`}>
                <MessageSquare className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{conv.title}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{preview}</p>
                </div>
              </button>
            )
          })}
        </div>
      </ScrollArea>

      {/* Agent Info */}
      <div className="px-3 py-3 border-t-2 border-border">
        <div className="flex items-center gap-2 px-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs text-muted-foreground">Meta Ads Strategist Agent</span>
        </div>
      </div>
    </div>
  )
}
