'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { callAIAgent, extractText } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import Sidebar from './sections/Sidebar'
import ChatArea from './sections/ChatArea'
import InputBar from './sections/InputBar'

const AGENT_ID = '69a4ca74bda11ef6b419ebc4'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  sessionId: string
}

const SAMPLE_MESSAGES: Message[] = [
  {
    id: 'sample-1',
    role: 'user',
    content: 'Help me build a complete campaign structure for my e-commerce store following Meta 2025 best practices',
    timestamp: new Date(),
  },
  {
    id: 'sample-2',
    role: 'assistant',
    content: `# Campaign Structure for E-Commerce (Meta 2025)\n\n## Overview\nFollowing the 2025 Meta Ads best practices, here is a recommended 3-tier campaign structure for your e-commerce store.\n\n## Campaign Tiers\n\n### 1. Top of Funnel (Cold Traffic)\n- **Objective:** Awareness / Reach\n- **Budget:** 40% of total ad spend\n- **Targeting:** Broad audiences, lookalikes\n- **Ad Format:** Video ads, carousel\n\n### 2. Middle of Funnel (Warm Traffic)\n- **Objective:** Engagement / Traffic\n- **Budget:** 30% of total ad spend\n- **Targeting:** Engaged visitors, video viewers\n- **Ad Format:** Dynamic product ads, collection ads\n\n### 3. Bottom of Funnel (Hot Traffic)\n- **Objective:** Conversions / Sales\n- **Budget:** 30% of total ad spend\n- **Targeting:** Cart abandoners, past purchasers\n- **Ad Format:** Single image with strong CTA\n\n## Naming Convention\n| Level | Format |\n|---|---|\n| Campaign | [Objective]_[Funnel]_[Date] |\n| Ad Set | [Audience]_[Placement]_[Budget] |\n| Ad | [Creative]_[Hook]_[CTA] |\n\n## Key KPIs to Track\n- **ROAS** target: 3x minimum\n- **CPM** benchmark: $8-15\n- **CTR** goal: >1.5%\n- **CPA** threshold: varies by product margin\n\n---\n\n> Start with this structure, then optimize based on 7-day performance data.`,
    timestamp: new Date(),
  },
  {
    id: 'sample-3',
    role: 'user',
    content: 'Generate cold/warm/hot ad copy variations for a fitness supplement brand',
    timestamp: new Date(),
  },
  {
    id: 'sample-4',
    role: 'assistant',
    content: `# Ad Copy Variations by Funnel Temperature\n\n## Cold Audience (Awareness)\n**Hook:** "Most people waste money on supplements that don't work."\n\n**Body:** Discover the science-backed formula that 50,000+ athletes trust for peak performance. No fillers. No BS. Just results.\n\n**CTA:** Learn More\n\n---\n\n## Warm Audience (Consideration)\n**Hook:** "You viewed our products - here's why customers never switch back."\n\n**Body:** Join the 4.9-star rated community. See real transformations from people just like you. Limited time: Free shipping on your first order.\n\n**CTA:** Shop Now\n\n---\n\n## Hot Audience (Conversion)\n**Hook:** "Your cart is waiting - and so is your 20% discount."\n\n**Body:** Don't miss out! Complete your order now and get free express shipping + a bonus shaker bottle. Offer expires in 24 hours.\n\n**CTA:** Complete Purchase\n\n---\n\n### Best Practices\n- Test 3-5 hooks per temperature\n- Use **social proof** in warm copy\n- Create **urgency** in hot copy\n- Always match **landing page** to ad message`,
    timestamp: new Date(),
  },
]

function createNewConversation(): Conversation {
  const id = Date.now().toString() + Math.random().toString(36).slice(2, 6)
  return {
    id,
    title: 'New Chat',
    messages: [],
    createdAt: new Date(),
    sessionId: id,
  }
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Page() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const init = createNewConversation()
    return [init]
  })
  const [activeConvId, setActiveConvId] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Set initial active conversation on mount
  useEffect(() => {
    if (!activeConvId && conversations.length > 0) {
      setActiveConvId(conversations[0].id)
    }
  }, [activeConvId, conversations])

  const activeConversation = conversations.find((c) => c.id === activeConvId)
  const displayMessages = sampleMode ? SAMPLE_MESSAGES : (activeConversation?.messages ?? [])

  const updateConversation = useCallback((convId: string, updater: (conv: Conversation) => Conversation) => {
    setConversations((prev) => prev.map((c) => (c.id === convId ? updater(c) : c)))
  }, [])

  const handleSendMessage = useCallback(async (message: string) => {
    if (loading) return
    const convId = activeConvId
    if (!convId) return

    if (sampleMode) setSampleMode(false)

    const userMsg: Message = {
      id: Date.now().toString() + '-user',
      role: 'user',
      content: message,
      timestamp: new Date(),
    }

    updateConversation(convId, (conv) => {
      const isFirst = conv.messages.length === 0
      return {
        ...conv,
        title: isFirst ? (message.length > 35 ? message.slice(0, 35) + '...' : message) : conv.title,
        messages: [...conv.messages, userMsg],
      }
    })

    setLoading(true)
    setActiveAgentId(AGENT_ID)

    try {
      const currentConv = conversations.find((c) => c.id === convId)
      const sessionId = currentConv?.sessionId ?? convId

      const result = await callAIAgent(message, AGENT_ID, { session_id: sessionId })

      let text = ''
      if (result.success && result.response?.status === 'success') {
        text = result.response?.result?.response || extractText(result.response) || result.response?.message || ''
      } else {
        text = result.error || result.response?.message || 'Sorry, I could not process your request. Please try again.'
      }

      const assistantMsg: Message = {
        id: Date.now().toString() + '-assistant',
        role: 'assistant',
        content: text,
        timestamp: new Date(),
      }

      updateConversation(convId, (conv) => ({
        ...conv,
        messages: [...conv.messages, assistantMsg],
      }))
    } catch {
      const errorMsg: Message = {
        id: Date.now().toString() + '-error',
        role: 'assistant',
        content: 'An unexpected error occurred. Please try again.',
        timestamp: new Date(),
      }
      updateConversation(convId, (conv) => ({
        ...conv,
        messages: [...conv.messages, errorMsg],
      }))
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [loading, activeConvId, sampleMode, conversations, updateConversation])

  const handleNewChat = useCallback(() => {
    if (sampleMode) setSampleMode(false)
    const newConv = createNewConversation()
    setConversations((prev) => [newConv, ...prev])
    setActiveConvId(newConv.id)
  }, [sampleMode])

  const handleSelectConversation = useCallback((id: string) => {
    if (sampleMode) setSampleMode(false)
    setActiveConvId(id)
  }, [sampleMode])

  return (
    <ErrorBoundary>
      <div className="flex h-screen bg-background text-foreground overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
          conversations={conversations}
          activeConversationId={activeConvId}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
          onSendPrompt={handleSendMessage}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center justify-between px-4 py-3 border-b-2 border-border bg-card/50 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <h2 className="font-extrabold text-sm tracking-tight text-foreground">
                {activeConversation?.title === 'New Chat' ? 'Meta Ads Strategist' : (activeConversation?.title ?? 'Meta Ads Strategist')}
              </h2>
              {activeAgentId && (
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                  <span className="text-xs text-muted-foreground">Processing</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} className="data-[state=checked]:bg-accent" />
            </div>
          </div>

          <ChatArea
            messages={displayMessages}
            loading={loading}
            onSendPrompt={handleSendMessage}
          />

          <InputBar
            onSendMessage={handleSendMessage}
            loading={loading}
          />
        </div>
      </div>
    </ErrorBoundary>
  )
}
