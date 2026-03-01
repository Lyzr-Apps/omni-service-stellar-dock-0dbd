'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import {
  FiMessageSquare,
  FiClock,
  FiCheckCircle,
  FiAlertTriangle,
  FiStar,
  FiTrendingUp,
  FiTrendingDown,
  FiUser,
  FiPhone,
  FiMail,
} from 'react-icons/fi'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'

interface DashboardSectionProps {
  showSample: boolean
  onNavigate: (tab: string) => void
}

const SAMPLE_METRICS = [
  { label: 'Active Conversations', value: '47', icon: FiMessageSquare, trend: '+12%', up: true, color: 'text-emerald-600' },
  { label: 'Avg Response Time', value: '1.8s', icon: FiClock, trend: '-0.3s', up: true, color: 'text-blue-600' },
  { label: 'Resolution Rate', value: '94.2%', icon: FiCheckCircle, trend: '+2.1%', up: true, color: 'text-green-600' },
  { label: 'Escalations Today', value: '5', icon: FiAlertTriangle, trend: '+2', up: false, color: 'text-amber-600' },
  { label: 'CSAT Score', value: '4.7', icon: FiStar, trend: '+0.2', up: true, color: 'text-yellow-500' },
]

const SAMPLE_ESCALATIONS = [
  { id: 1, customer: 'Sarah Mitchell', issue: 'Billing dispute - overcharged $45', channel: 'Chat', time: '3 min ago', priority: 'High' },
  { id: 2, customer: 'James Rodriguez', issue: 'Product defect - requesting replacement', channel: 'Email', time: '8 min ago', priority: 'Medium' },
  { id: 3, customer: 'Emily Chen', issue: 'Account locked - cannot reset password', channel: 'Phone', time: '12 min ago', priority: 'High' },
  { id: 4, customer: 'David Kim', issue: 'Delivery not received - order #8847', channel: 'WhatsApp', time: '18 min ago', priority: 'Medium' },
]

const CHANNEL_DATA = [
  { name: 'Chat', value: 35, color: 'hsl(160, 85%, 35%)' },
  { name: 'Email', value: 25, color: 'hsl(200, 70%, 50%)' },
  { name: 'WhatsApp', value: 20, color: 'hsl(142, 70%, 45%)' },
  { name: 'Phone', value: 12, color: 'hsl(45, 95%, 50%)' },
  { name: 'SMS', value: 5, color: 'hsl(280, 65%, 55%)' },
  { name: 'Social', value: 3, color: 'hsl(340, 75%, 55%)' },
]

const SAMPLE_ACTIVITY = [
  { agent: 'AI Agent', action: 'Resolved FAQ query', time: '1 min ago', icon: FiCheckCircle },
  { agent: 'AI Agent', action: 'Escalated billing dispute', time: '3 min ago', icon: FiAlertTriangle },
  { agent: 'AI Agent', action: 'Processed return request', time: '5 min ago', icon: FiMessageSquare },
  { agent: 'Voice Agent', action: 'Completed support call', time: '7 min ago', icon: FiPhone },
  { agent: 'AI Agent', action: 'Sent order tracking info', time: '10 min ago', icon: FiMail },
]

export default function DashboardSection({ showSample, onNavigate }: DashboardSectionProps) {
  if (!showSample) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Overview of your customer service operations</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="glass-panel border-border/50">
              <CardContent className="p-5">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-12" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="flex items-center justify-center h-48">
          <div className="text-center">
            <FiMessageSquare className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">Enable sample data to view dashboard metrics</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Toggle the switch in the header to see demo data</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Overview of your customer service operations</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {SAMPLE_METRICS.map((metric) => {
          const Icon = metric.icon
          const TrendIcon = metric.up ? FiTrendingUp : FiTrendingDown
          return (
            <Card key={metric.label} className="glass-panel border-border/50 hover:shadow-lg transition-all duration-300">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{metric.label}</span>
                  <Icon className={`h-4 w-4 ${metric.color}`} />
                </div>
                <div className="text-2xl font-semibold text-foreground">{metric.value}</div>
                <div className="flex items-center gap-1 mt-1">
                  <TrendIcon className={`h-3 w-3 ${metric.up ? 'text-emerald-500' : 'text-red-500'}`} />
                  <span className={`text-xs font-medium ${metric.up ? 'text-emerald-600' : 'text-red-600'}`}>{metric.trend}</span>
                  <span className="text-xs text-muted-foreground">vs last week</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Escalations */}
        <div className="lg:col-span-2">
          <Card className="glass-panel border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FiAlertTriangle className="h-4 w-4 text-amber-500" />
                Recent Escalations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[280px]">
                <div className="space-y-3">
                  {SAMPLE_ESCALATIONS.map((esc) => (
                    <div key={esc.id} className="flex items-center justify-between p-3 rounded-lg bg-background/60 border border-border/40 hover:border-primary/30 transition-colors">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <FiUser className="h-4 w-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{esc.customer}</p>
                          <p className="text-xs text-muted-foreground truncate">{esc.issue}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                        <Badge variant={esc.priority === 'High' ? 'destructive' : 'secondary'} className="text-xs">{esc.priority}</Badge>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{esc.time}</span>
                        <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => onNavigate('conversations')}>Take Over</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Chart + Activity */}
        <div className="space-y-6">
          {/* Channel Distribution */}
          <Card className="glass-panel border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Channel Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[140px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={CHANNEL_DATA} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value">
                      {CHANNEL_DATA.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => [`${value}%`, '']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {CHANNEL_DATA.map((ch) => (
                  <div key={ch.name} className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: ch.color }} />
                    <span className="text-xs text-muted-foreground truncate">{ch.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Agent Activity */}
          <Card className="glass-panel border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">Agent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[120px]">
                <div className="space-y-2">
                  {SAMPLE_ACTIVITY.map((act, i) => {
                    const ActIcon = act.icon
                    return (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <ActIcon className="h-3 w-3 text-primary flex-shrink-0" />
                        <span className="text-foreground font-medium">{act.agent}</span>
                        <span className="text-muted-foreground truncate">{act.action}</span>
                        <span className="text-muted-foreground/60 ml-auto whitespace-nowrap">{act.time}</span>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
