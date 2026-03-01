'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { callAIAgent } from '@/lib/aiAgent'
import {
  FiMessageSquare,
  FiSearch,
  FiSend,
  FiMail,
  FiPhone,
  FiSmartphone,
  FiGlobe,
  FiAlertTriangle,
  FiUser,
  FiLoader,
} from 'react-icons/fi'
import { FaWhatsapp } from 'react-icons/fa'

interface ConversationsSectionProps {
  showSample: boolean
  activeAgentId: string | null
  onAgentCall: (id: string | null) => void
}

interface ChatMessage {
  id: string
  role: 'customer' | 'agent'
  text: string
  time: string
  intent?: string
  confidence?: number
  requiresEscalation?: boolean
  escalationReason?: string
  suggestedActions?: string[]
  sources?: string[]
}

interface Conversation {
  id: string
  customer: string
  channel: string
  lastMessage: string
  time: string
  status: 'Active' | 'Escalated' | 'Resolved'
  unread: number
}

const TEXT_AGENT_ID = '69a38a743b5e8b913b82c67e'

const CHANNEL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Chat: FiMessageSquare,
  Email: FiMail,
  Phone: FiPhone,
  WhatsApp: FaWhatsapp,
  SMS: FiSmartphone,
  Social: FiGlobe,
  Voice: FiPhone,
}

const SAMPLE_CONVERSATIONS: Conversation[] = [
  { id: '1', customer: 'Sarah Mitchell', channel: 'Chat', lastMessage: 'I was charged twice for my order #4521', time: '2m ago', status: 'Escalated', unread: 2 },
  { id: '2', customer: 'James Rodriguez', channel: 'Email', lastMessage: 'How do I track my return shipment?', time: '5m ago', status: 'Active', unread: 1 },
  { id: '3', customer: 'Emily Chen', channel: 'WhatsApp', lastMessage: 'Thanks for the help!', time: '12m ago', status: 'Resolved', unread: 0 },
  { id: '4', customer: 'David Kim', channel: 'SMS', lastMessage: 'My delivery hasnt arrived yet', time: '18m ago', status: 'Active', unread: 1 },
  { id: '5', customer: 'Lisa Thompson', channel: 'Social', lastMessage: 'Can you help me with a product question?', time: '25m ago', status: 'Active', unread: 0 },
  { id: '6', customer: 'Michael Brown', channel: 'Phone', lastMessage: 'Call ended - issue resolved', time: '32m ago', status: 'Resolved', unread: 0 },
]

const SAMPLE_MESSAGES: ChatMessage[] = [
  { id: 'm1', role: 'customer', text: 'Hi, I was charged twice for my order #4521. Can you help?', time: '2:41 PM' },
  { id: 'm2', role: 'agent', text: 'I understand your concern about the double charge on order #4521. Let me look into this for you right away. I can see that a duplicate transaction was processed. I will initiate a refund for the extra charge immediately.', time: '2:41 PM', intent: 'return_refund', confidence: 0.95 },
  { id: 'm3', role: 'customer', text: 'How long will the refund take?', time: '2:42 PM' },
  { id: 'm4', role: 'agent', text: 'The refund will be processed within 3-5 business days and will appear on your original payment method. You will receive a confirmation email once it has been initiated. Is there anything else I can help you with?', time: '2:42 PM', intent: 'faq', confidence: 0.92, suggestedActions: ['Check refund status', 'View order details', 'Contact billing'] },
]

const CHANNELS = ['All', 'Chat', 'Email', 'WhatsApp', 'SMS', 'Social', 'Voice']

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

export default function ConversationsSection({ showSample, activeAgentId, onAgentCall }: ConversationsSectionProps) {
  const [selectedConv, setSelectedConv] = useState<string | null>(showSample ? '1' : null)
  const [messages, setMessages] = useState<ChatMessage[]>(showSample ? SAMPLE_MESSAGES : [])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [channelFilter, setChannelFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (showSample && messages.length === 0) {
      setMessages(SAMPLE_MESSAGES)
      setSelectedConv('1')
    }
  }, [showSample])

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const conversations = showSample ? SAMPLE_CONVERSATIONS : []
  const filtered = conversations.filter((c) => {
    const matchChannel = channelFilter === 'All' || c.channel === channelFilter
    const matchSearch = !searchQuery || c.customer.toLowerCase().includes(searchQuery.toLowerCase()) || c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
    return matchChannel && matchSearch
  })

  const statusColor = (s: string) => {
    if (s === 'Active') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
    if (s === 'Escalated') return 'bg-amber-100 text-amber-700 border-amber-200'
    return 'bg-gray-100 text-gray-600 border-gray-200'
  }

  const handleSend = async (message?: string) => {
    const text = message || inputValue.trim()
    if (!text) return
    setError(null)

    const now = new Date()
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'customer', text, time: timeStr }
    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setLoading(true)
    onAgentCall(TEXT_AGENT_ID)

    try {
      const result = await callAIAgent(text, TEXT_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result || {}
        const responseText = data?.response_text || result?.response?.message || 'No response received.'
        const intent = data?.intent_detected || 'general_inquiry'
        const confidence = data?.confidence_score || 0
        const needsEscalation = data?.requires_escalation || false
        const escalationReason = data?.escalation_reason || ''
        const suggestions = Array.isArray(data?.suggested_actions) ? data.suggested_actions : []
        const sources = Array.isArray(data?.knowledge_sources_used) ? data.knowledge_sources_used : []

        const agentMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'agent',
          text: responseText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          intent,
          confidence,
          requiresEscalation: needsEscalation,
          escalationReason,
          suggestedActions: suggestions,
          sources,
        }
        setMessages((prev) => [...prev, agentMsg])
      } else {
        setError(result?.error || 'Failed to get response')
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
      onAgentCall(null)
    }
  }

  return (
    <div className="space-y-4 h-full">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Conversations</h1>
        <p className="text-sm text-muted-foreground mt-1">Unified inbox across all channels</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" style={{ height: 'calc(100vh - 200px)' }}>
        {/* Left: Conversation List */}
        <Card className="glass-panel border-border/50 lg:col-span-1 flex flex-col overflow-hidden">
          <CardHeader className="pb-3 flex-shrink-0">
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search conversations..." className="pl-9 h-9 text-sm bg-background/60" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {CHANNELS.map((ch) => (
                <button key={ch} onClick={() => setChannelFilter(ch)} className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${channelFilter === ch ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}>
                  {ch}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-hidden p-0">
            <ScrollArea className="h-full">
              {!showSample ? (
                <div className="flex flex-col items-center justify-center h-48 px-4">
                  <FiMessageSquare className="h-8 w-8 text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground text-center">No conversations yet. Enable sample data or start a new chat below.</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 px-4">
                  <p className="text-sm text-muted-foreground">No conversations match your filter</p>
                </div>
              ) : (
                <div className="divide-y divide-border/40">
                  {filtered.map((conv) => {
                    const ChannelIcon = CHANNEL_ICONS[conv.channel] || FiMessageSquare
                    return (
                      <button key={conv.id} onClick={() => { setSelectedConv(conv.id); if (conv.id === '1' && showSample) setMessages(SAMPLE_MESSAGES) }} className={`w-full text-left p-3 hover:bg-primary/5 transition-colors ${selectedConv === conv.id ? 'bg-primary/10 border-l-2 border-l-primary' : ''}`}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <FiUser className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <span className="text-sm font-medium text-foreground truncate">{conv.customer}</span>
                          </div>
                          <span className="text-xs text-muted-foreground flex-shrink-0">{conv.time}</span>
                        </div>
                        <div className="flex items-center gap-2 ml-10">
                          <ChannelIcon className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                          <p className="text-xs text-muted-foreground truncate flex-1">{conv.lastMessage}</p>
                          <span className={`text-xs px-1.5 py-0.5 rounded-full border ${statusColor(conv.status)}`}>{conv.status}</span>
                          {conv.unread > 0 && <span className="h-4 w-4 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center flex-shrink-0">{conv.unread}</span>}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Right: Chat Panel */}
        <Card className="glass-panel border-border/50 lg:col-span-2 flex flex-col overflow-hidden">
          {selectedConv || !showSample ? (
            <>
              {/* Chat Header */}
              {selectedConv && showSample && (
                <CardHeader className="pb-3 border-b border-border/40 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
                        <FiUser className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{filtered.find((c) => c.id === selectedConv)?.customer ?? 'Customer'}</p>
                        <p className="text-xs text-muted-foreground">via {filtered.find((c) => c.id === selectedConv)?.channel ?? 'Chat'}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">{filtered.find((c) => c.id === selectedConv)?.status ?? 'Active'}</Badge>
                  </div>
                </CardHeader>
              )}

              {/* Messages */}
              <CardContent className="flex-1 overflow-hidden p-0">
                <div ref={scrollRef} className="h-full overflow-y-auto p-4 space-y-4">
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'customer' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[75%] ${msg.role === 'customer' ? 'bg-primary text-primary-foreground rounded-2xl rounded-br-sm' : 'bg-card border border-border/60 rounded-2xl rounded-bl-sm'} px-4 py-2.5`}>
                        {msg.role === 'agent' ? renderMarkdown(msg.text) : <p className="text-sm">{msg.text}</p>}
                        <div className={`flex items-center gap-2 mt-1.5 ${msg.role === 'customer' ? 'justify-end' : 'justify-start'}`}>
                          <span className={`text-xs ${msg.role === 'customer' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{msg.time}</span>
                          {msg.intent && <Badge variant="outline" className="text-xs h-4 px-1.5">{msg.intent}</Badge>}
                          {(msg.confidence ?? 0) > 0 && <span className="text-xs text-muted-foreground">{((msg.confidence ?? 0) * 100).toFixed(0)}%</span>}
                        </div>
                        {msg.requiresEscalation && (
                          <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                            <div className="flex items-center gap-1.5">
                              <FiAlertTriangle className="h-3 w-3 text-amber-600" />
                              <span className="text-xs font-medium text-amber-700">Escalation Required</span>
                            </div>
                            {msg.escalationReason && <p className="text-xs text-amber-600 mt-1">{msg.escalationReason}</p>}
                          </div>
                        )}
                        {Array.isArray(msg.suggestedActions) && msg.suggestedActions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {msg.suggestedActions.map((action, i) => (
                              <button key={i} onClick={() => handleSend(action)} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors">{action}</button>
                            ))}
                          </div>
                        )}
                        {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                          <div className="mt-2 pt-1.5 border-t border-border/30">
                            <span className="text-xs text-muted-foreground">Sources: {msg.sources.join(', ')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-card border border-border/60 rounded-2xl rounded-bl-sm px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FiLoader className="h-4 w-4 text-primary animate-spin" />
                          <span className="text-sm text-muted-foreground">Agent is typing...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>

              {/* Input */}
              <div className="p-3 border-t border-border/40 flex-shrink-0">
                {error && <div className="mb-2 p-2 bg-destructive/10 text-destructive text-xs rounded-lg">{error}</div>}
                <div className="flex items-center gap-2">
                  <Input placeholder="Type a message to the AI agent..." className="flex-1 h-10 text-sm bg-background/60" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }} disabled={loading} />
                  <Button size="sm" onClick={() => handleSend()} disabled={loading || !inputValue.trim()} className="h-10 px-4">
                    <FiSend className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FiMessageSquare className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground">Select a conversation to view details</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
