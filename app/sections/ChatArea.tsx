'use client'

import React, { useEffect, useRef } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyToClipboard } from '@/lib/clipboard'
import {
  Sparkles,
  Copy,
  Check,
  LayoutGrid,
  Pencil,
  Tag,
  BarChart3,
  Loader2,
} from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface ChatAreaProps {
  messages: Message[]
  loading: boolean
  onSendPrompt: (prompt: string) => void
}

function formatInline(text: string): React.ReactNode {
  // Handle **bold**, *italic*, `code`, and [links](url)
  const parts: React.ReactNode[] = []
  let remaining = text
  let keyIdx = 0

  while (remaining.length > 0) {
    // Links [text](url)
    const linkMatch = remaining.match(/\[([^\]]+)\]\(([^)]+)\)/)
    // Inline code `code`
    const codeMatch = remaining.match(/`([^`]+)`/)
    // Bold **text**
    const boldMatch = remaining.match(/\*\*([^*]+)\*\*/)
    // Italic *text*
    const italicMatch = remaining.match(/(?<!\*)\*([^*]+)\*(?!\*)/)

    const matches = [
      linkMatch ? { type: 'link', match: linkMatch } : null,
      codeMatch ? { type: 'code', match: codeMatch } : null,
      boldMatch ? { type: 'bold', match: boldMatch } : null,
      italicMatch ? { type: 'italic', match: italicMatch } : null,
    ].filter(Boolean).sort((a, b) => (a!.match!.index ?? 999) - (b!.match!.index ?? 999))

    if (matches.length === 0) {
      parts.push(remaining)
      break
    }

    const first = matches[0]!
    const idx = first.match!.index ?? 0

    if (idx > 0) {
      parts.push(remaining.slice(0, idx))
    }

    if (first.type === 'link') {
      parts.push(<a key={keyIdx++} href={first.match![2]} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2 hover:text-accent/80">{first.match![1]}</a>)
    } else if (first.type === 'code') {
      parts.push(<code key={keyIdx++} className="px-1.5 py-0.5 rounded-md bg-muted text-sm font-mono">{first.match![1]}</code>)
    } else if (first.type === 'bold') {
      parts.push(<strong key={keyIdx++} className="font-bold">{first.match![1]}</strong>)
    } else if (first.type === 'italic') {
      parts.push(<em key={keyIdx++}>{first.match![1]}</em>)
    }

    remaining = remaining.slice(idx + first.match![0].length)
  }

  return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : <>{parts}</>
}

function renderMarkdown(text: string): React.ReactNode {
  if (!text) return null

  const lines = text.split('\n')
  const elements: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Code block
    if (line.trimStart().startsWith('```')) {
      const lang = line.trim().slice(3)
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++ // skip closing ```
      elements.push(
        <div key={elements.length} className="my-3 rounded-xl overflow-hidden border-2 border-border">
          {lang && <div className="px-4 py-1.5 bg-muted/50 text-xs text-muted-foreground font-mono border-b border-border">{lang}</div>}
          <pre className="p-4 overflow-x-auto bg-muted/30"><code className="text-sm font-mono leading-relaxed">{codeLines.join('\n')}</code></pre>
        </div>
      )
      continue
    }

    // Table detection
    if (line.includes('|') && i + 1 < lines.length && lines[i + 1]?.match(/^\|[\s-:|]+\|$/)) {
      const headerCells = line.split('|').map(c => c.trim()).filter(Boolean)
      i += 2 // skip header and separator
      const rows: string[][] = []
      while (i < lines.length && lines[i].includes('|')) {
        rows.push(lines[i].split('|').map(c => c.trim()).filter(Boolean))
        i++
      }
      elements.push(
        <div key={elements.length} className="my-3 overflow-x-auto rounded-xl border-2 border-border">
          <table className="w-full text-sm">
            <thead><tr className="bg-muted/50">{headerCells.map((h, hi) => <th key={hi} className="px-4 py-2.5 text-left font-bold text-foreground border-b-2 border-border">{formatInline(h)}</th>)}</tr></thead>
            <tbody>{rows.map((row, ri) => <tr key={ri} className="border-b border-border/50 hover:bg-muted/20 transition-colors">{row.map((cell, ci) => <td key={ci} className="px-4 py-2 text-muted-foreground">{formatInline(cell)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )
      continue
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      elements.push(<hr key={elements.length} className="my-4 border-border" />)
      i++
      continue
    }

    // Headers
    if (line.startsWith('#### ')) {
      elements.push(<h4 key={elements.length} className="font-bold text-sm mt-4 mb-1.5 tracking-tight text-foreground">{formatInline(line.slice(5))}</h4>)
      i++; continue
    }
    if (line.startsWith('### ')) {
      elements.push(<h3 key={elements.length} className="font-bold text-base mt-5 mb-2 tracking-tight text-foreground">{formatInline(line.slice(4))}</h3>)
      i++; continue
    }
    if (line.startsWith('## ')) {
      elements.push(<h2 key={elements.length} className="font-extrabold text-lg mt-5 mb-2 tracking-tight text-foreground">{formatInline(line.slice(3))}</h2>)
      i++; continue
    }
    if (line.startsWith('# ')) {
      elements.push(<h1 key={elements.length} className="font-extrabold text-xl mt-6 mb-3 tracking-tight text-foreground">{formatInline(line.slice(2))}</h1>)
      i++; continue
    }

    // Unordered list
    if (/^\s*[-*]\s/.test(line)) {
      const listItems: React.ReactNode[] = []
      while (i < lines.length && /^\s*[-*]\s/.test(lines[i])) {
        const indent = lines[i].search(/\S/)
        const text = lines[i].replace(/^\s*[-*]\s/, '')
        listItems.push(<li key={listItems.length} className={`${indent > 0 ? 'ml-4' : ''} list-disc text-sm leading-relaxed text-muted-foreground`}>{formatInline(text)}</li>)
        i++
      }
      elements.push(<ul key={elements.length} className="ml-4 my-2 space-y-1">{listItems}</ul>)
      continue
    }

    // Ordered list
    if (/^\s*\d+\.\s/.test(line)) {
      const listItems: React.ReactNode[] = []
      while (i < lines.length && /^\s*\d+\.\s/.test(lines[i])) {
        const text = lines[i].replace(/^\s*\d+\.\s/, '')
        listItems.push(<li key={listItems.length} className="list-decimal text-sm leading-relaxed text-muted-foreground">{formatInline(text)}</li>)
        i++
      }
      elements.push(<ol key={elements.length} className="ml-4 my-2 space-y-1">{listItems}</ol>)
      continue
    }

    // Blockquote
    if (line.trimStart().startsWith('> ')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trimStart().startsWith('> ')) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''))
        i++
      }
      elements.push(
        <blockquote key={elements.length} className="my-3 pl-4 border-l-4 border-accent/50 text-sm text-muted-foreground italic leading-relaxed">
          {quoteLines.map((ql, qi) => <p key={qi}>{formatInline(ql)}</p>)}
        </blockquote>
      )
      continue
    }

    // Empty line
    if (!line.trim()) {
      elements.push(<div key={elements.length} className="h-2" />)
      i++; continue
    }

    // Paragraph
    elements.push(<p key={elements.length} className="text-sm leading-relaxed text-muted-foreground">{formatInline(line)}</p>)
    i++
  }

  return <div className="space-y-1">{elements}</div>
}

function detectTemperature(text: string): ('cold' | 'warm' | 'hot')[] {
  const temps: ('cold' | 'warm' | 'hot')[] = []
  const lower = text.toLowerCase()
  if (lower.includes('cold') || lower.includes('awareness') || lower.includes('top of funnel') || lower.includes('tofu')) temps.push('cold')
  if (lower.includes('warm') || lower.includes('consideration') || lower.includes('middle of funnel') || lower.includes('mofu')) temps.push('warm')
  if (lower.includes('hot') || lower.includes('conversion') || lower.includes('bottom of funnel') || lower.includes('bofu')) temps.push('hot')
  return temps
}

const TEMP_STYLES = {
  cold: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  warm: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  hot: 'bg-red-500/20 text-red-400 border-red-500/30',
}

const SUGGESTION_CARDS = [
  { text: 'Analyze my business DNA and create a full campaign structure', icon: LayoutGrid },
  { text: 'Generate cold/warm/hot ad copy variations with hooks and CTAs', icon: Pencil },
  { text: 'Set up naming conventions for campaigns at scale', icon: Tag },
  { text: 'Optimize my KPIs with alert thresholds and action plans', icon: BarChart3 },
]

export default function ChatArea({ messages, loading, onSendPrompt }: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const [copiedId, setCopiedId] = React.useState<string | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleCopy = async (content: string, id: string) => {
    const ok = await copyToClipboard(content)
    if (ok) {
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    }
  }

  // Empty state
  if (messages.length === 0 && !loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        <div className="max-w-2xl w-full text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent/15 mb-2">
            <Sparkles className="h-8 w-8 text-accent" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Meta Ads Strategist</h1>
          <p className="text-muted-foreground text-base leading-relaxed max-w-lg mx-auto">Your AI-powered Meta Ads consultant. Powered by the complete Meta Ads 2025 manual.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8">
            {SUGGESTION_CARDS.map((card) => (
              <Card key={card.text} className="border-2 border-border hover:border-accent/40 bg-card hover:bg-secondary/50 transition-all duration-300 cursor-pointer rounded-2xl shadow-lg hover:shadow-xl" onClick={() => onSendPrompt(card.text)}>
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <card.icon className="h-4 w-4 text-accent" />
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed text-left">{card.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <ScrollArea className="flex-1">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[80%] px-5 py-3 rounded-2xl text-sm leading-relaxed" style={{ background: 'hsl(24 80% 45% / 0.2)' }}>
                  {msg.content}
                </div>
              </div>
            )
          }

          const temps = detectTemperature(msg.content)
          return (
            <div key={msg.id} className="flex justify-start">
              <div className="max-w-[90%] w-full">
                <div className="bg-card border-2 border-border rounded-2xl px-5 py-4 shadow-lg">
                  {temps.length > 0 && (
                    <div className="flex gap-2 mb-3">
                      {temps.map((t) => (
                        <Badge key={t} variant="outline" className={`${TEMP_STYLES[t]} rounded-full border text-xs font-semibold capitalize`}>{t}</Badge>
                      ))}
                    </div>
                  )}
                  <div className="prose-sm">{renderMarkdown(msg.content)}</div>
                  <div className="flex items-center justify-end mt-3 pt-2 border-t border-border/50">
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground rounded-xl gap-1.5" onClick={() => handleCopy(msg.content, msg.id)}>
                      {copiedId === msg.id ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-card border-2 border-border rounded-2xl px-5 py-4 shadow-lg">
              <div className="flex items-center gap-3">
                <Loader2 className="h-4 w-4 animate-spin text-accent" />
                <span className="text-sm text-muted-foreground">Analyzing the manual...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  )
}
