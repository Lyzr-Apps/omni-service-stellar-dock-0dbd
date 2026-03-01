'use client'

import React, { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  FiGrid,
  FiMessageSquare,
  FiPhone,
  FiBook,
  FiActivity,
  FiHeadphones,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi'

import DashboardSection from './sections/DashboardSection'
import ConversationsSection from './sections/ConversationsSection'
import VoiceMonitorSection from './sections/VoiceMonitorSection'
import KnowledgeBaseSection from './sections/KnowledgeBaseSection'

// --- ErrorBoundary ---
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
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Agent Info ---
const AGENTS = [
  {
    id: '69a38a743b5e8b913b82c67e',
    name: 'Text Customer Service Agent',
    type: 'JSON',
    purpose: 'Handles text-based customer interactions across all channels',
  },
  {
    id: '69a38a7403b0071c99839cde',
    name: 'Voice Customer Service Agent',
    type: 'Voice',
    purpose: 'Handles inbound phone calls with spoken responses',
  },
]

// --- Nav Items ---
const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: FiGrid },
  { key: 'conversations', label: 'Conversations', icon: FiMessageSquare },
  { key: 'voice', label: 'Voice Monitor', icon: FiPhone },
  { key: 'knowledge', label: 'Knowledge Base', icon: FiBook },
]

export default function Page() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <ErrorBoundary>
      <div className="min-h-screen gradient-bg text-foreground flex">
        {/* Sidebar */}
        <aside className={`flex-shrink-0 border-r border-border/50 glass-panel flex flex-col transition-all duration-300 ${sidebarCollapsed ? 'w-[68px]' : 'w-[240px]'}`}>
          {/* Logo */}
          <div className="p-4 border-b border-border/40">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 shadow-md shadow-emerald-500/20">
                <FiHeadphones className="h-5 w-5 text-white" />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <h1 className="text-base font-semibold text-foreground tracking-tight">OmniServe</h1>
                  <p className="text-xs text-muted-foreground truncate">Customer Service</p>
                </div>
              )}
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.key
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary/10 text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <Icon className={`h-[18px] w-[18px] flex-shrink-0 ${isActive ? 'text-primary' : ''}`} />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                  {!sidebarCollapsed && item.key === 'conversations' && showSample && (
                    <span className="ml-auto h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">4</span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Quick Stats */}
          {!sidebarCollapsed && showSample && (
            <div className="p-4 border-t border-border/40 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Total Conversations</span>
                <span className="font-semibold text-foreground">1,247</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Active Agents</span>
                <span className="font-semibold text-foreground">2</span>
              </div>
            </div>
          )}

          {/* Agent Status */}
          {!sidebarCollapsed && (
            <div className="p-4 border-t border-border/40">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Agents</p>
              <div className="space-y-2">
                {AGENTS.map((agent) => (
                  <div key={agent.id} className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{agent.purpose}</p>
                    </div>
                    <Badge variant="outline" className="text-xs h-4 px-1 flex-shrink-0">{agent.type}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Collapse Toggle */}
          <div className="p-3 border-t border-border/40">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="w-full flex items-center justify-center p-2 rounded-lg hover:bg-muted/50 text-muted-foreground transition-colors"
            >
              {sidebarCollapsed ? <FiChevronRight className="h-4 w-4" /> : <FiChevronLeft className="h-4 w-4" />}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top Bar */}
          <header className="flex-shrink-0 h-14 border-b border-border/50 glass-panel flex items-center justify-between px-6">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-foreground">
                {NAV_ITEMS.find((n) => n.key === activeTab)?.label ?? 'Dashboard'}
              </h2>
              {activeAgentId && (
                <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 gap-1">
                  <FiActivity className="h-3 w-3 animate-pulse" />
                  Agent Active
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </header>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'dashboard' && (
              <DashboardSection
                showSample={showSample}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'conversations' && (
              <ConversationsSection
                showSample={showSample}
                activeAgentId={activeAgentId}
                onAgentCall={setActiveAgentId}
              />
            )}
            {activeTab === 'voice' && (
              <VoiceMonitorSection
                showSample={showSample}
                onAgentCall={setActiveAgentId}
              />
            )}
            {activeTab === 'knowledge' && (
              <KnowledgeBaseSection
                showSample={showSample}
              />
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
