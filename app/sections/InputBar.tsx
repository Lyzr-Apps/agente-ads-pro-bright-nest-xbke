'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Send, Upload, FileText, X, Loader2 } from 'lucide-react'
import { uploadAndTrainDocument, validateFile } from '@/lib/ragKnowledgeBase'

const RAG_ID = '69a4ca60f572c99c0ffc04dc'

interface InputBarProps {
  onSendMessage: (message: string) => void
  loading: boolean
}

const QUICK_CHIPS = [
  'Build Campaign',
  'Generate Copy',
  'Budget Plan',
  'KPI Check',
  'Naming System',
]

const PLACEHOLDERS = [
  'Ask about campaign structure...',
  'Generate ad copy for your funnel...',
  'Plan your Meta Ads budget...',
  'Optimize your KPI metrics...',
  'Set up naming conventions...',
]

export default function InputBar({ onSendMessage, loading }: InputBarProps) {
  const [input, setInput] = useState('')
  const [placeholderIdx, setPlaceholderIdx] = useState(0)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % PLACEHOLDERS.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  const adjustTextarea = useCallback(() => {
    const ta = textareaRef.current
    if (ta) {
      ta.style.height = 'auto'
      ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'
    }
  }, [])

  useEffect(() => {
    adjustTextarea()
  }, [input, adjustTextarea])

  const handleSend = () => {
    const trimmed = input.trim()
    if (!trimmed || loading) return
    onSendMessage(trimmed)
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleChipClick = (chip: string) => {
    if (loading) return
    onSendMessage(chip)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validation = validateFile(file)
    if (!validation.valid) {
      setUploadStatus(validation.error ?? 'Invalid file type')
      setTimeout(() => setUploadStatus(null), 4000)
      return
    }

    setUploading(true)
    setUploadStatus(`Uploading ${file.name}...`)

    const result = await uploadAndTrainDocument(RAG_ID, file)

    if (result.success) {
      setUploadStatus(`${file.name} uploaded and trained successfully`)
    } else {
      setUploadStatus(result.error ?? 'Upload failed')
    }

    setUploading(false)
    setTimeout(() => setUploadStatus(null), 4000)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="border-t-2 border-border bg-card/80 backdrop-blur-sm px-4 py-3">
      <div className="max-w-3xl mx-auto space-y-3">
        {/* Quick Chips */}
        <div className="flex flex-wrap gap-2">
          {QUICK_CHIPS.map((chip) => (
            <button key={chip} onClick={() => handleChipClick(chip)} disabled={loading} className="px-3.5 py-1.5 rounded-full bg-secondary hover:bg-accent/20 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all duration-200 border border-border hover:border-accent/40 disabled:opacity-50 disabled:cursor-not-allowed">
              {chip}
            </button>
          ))}
        </div>

        {/* Upload status */}
        {uploadStatus && (
          <div className="flex items-center gap-2">
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-muted-foreground" />
            )}
            <span className="text-xs text-muted-foreground">{uploadStatus}</span>
            {!uploading && (
              <button onClick={() => setUploadStatus(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        {/* Input area */}
        <div className="flex items-end gap-2">
          {/* File upload */}
          <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" onChange={handleFileUpload} className="hidden" />
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl text-muted-foreground hover:text-foreground hover:bg-secondary flex-shrink-0" onClick={() => fileInputRef.current?.click()} disabled={uploading} title="Upload document to knowledge base">
            <Upload className="h-4 w-4" />
          </Button>

          {/* Textarea */}
          <div className="flex-1 relative">
            <textarea ref={textareaRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder={PLACEHOLDERS[placeholderIdx]} rows={1} className="w-full resize-none rounded-2xl border-2 border-border bg-background px-4 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-accent transition-all" disabled={loading} />
          </div>

          {/* Send */}
          <Button onClick={handleSend} disabled={!input.trim() || loading} className="h-10 w-10 rounded-2xl bg-accent hover:bg-accent/80 text-accent-foreground flex-shrink-0 shadow-lg shadow-accent/20 transition-all duration-200 disabled:opacity-40" size="icon">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>

        <p className="text-xs text-center text-muted-foreground/60">Meta Ads Strategist uses AI to provide advertising guidance. Always verify recommendations.</p>
      </div>
    </div>
  )
}
