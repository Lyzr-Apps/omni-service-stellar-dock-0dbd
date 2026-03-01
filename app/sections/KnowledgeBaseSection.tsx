'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { crawlWebsite } from '@/lib/ragKnowledgeBase'
import {
  FiGlobe,
  FiBook,
  FiLoader,
  FiCheckCircle,
  FiAlertTriangle,
  FiHelpCircle,
  FiPackage,
  FiShield,
  FiTool,
} from 'react-icons/fi'

interface KnowledgeBaseSectionProps {
  showSample: boolean
}

const RAG_ID = '69a38a5000c2d274880f7f84'

const CATEGORIES = [
  { key: 'faqs', label: 'FAQs', icon: FiHelpCircle, description: 'Frequently asked questions and common issues' },
  { key: 'products', label: 'Product Info', icon: FiPackage, description: 'Product documentation and specifications' },
  { key: 'policies', label: 'Policies', icon: FiShield, description: 'Return, refund, and shipping policies' },
  { key: 'troubleshooting', label: 'Troubleshooting', icon: FiTool, description: 'Step-by-step troubleshooting guides' },
]

export default function KnowledgeBaseSection({ showSample }: KnowledgeBaseSectionProps) {
  const [crawlUrl, setCrawlUrl] = useState('')
  const [crawling, setCrawling] = useState(false)
  const [crawlStatus, setCrawlStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)

  const handleCrawl = async () => {
    if (!crawlUrl.trim()) return
    setCrawling(true)
    setCrawlStatus(null)

    try {
      const result = await crawlWebsite(RAG_ID, crawlUrl.trim())
      if (result.success) {
        setCrawlStatus({ type: 'success', message: result.message || 'Website crawled successfully!' })
        setCrawlUrl('')
      } else {
        setCrawlStatus({ type: 'error', message: result.error || 'Failed to crawl website' })
      }
    } catch {
      setCrawlStatus({ type: 'error', message: 'Network error during crawl' })
    } finally {
      setCrawling(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Knowledge Base</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage documents and resources for AI agent training</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Upload & Crawl */}
        <div className="lg:col-span-2 space-y-6">
          {/* File Upload */}
          <Card className="glass-panel border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FiBook className="h-4 w-4 text-primary" />
                Upload Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {uploadStatus && (
                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-lg flex items-center gap-2">
                  <FiCheckCircle className="h-4 w-4 flex-shrink-0" />
                  {uploadStatus}
                </div>
              )}
              <KnowledgeBaseUpload
                ragId={RAG_ID}
                onUploadSuccess={(doc) => {
                  setUploadStatus(`Document uploaded successfully! ${doc?.documentCount ? `(${doc.documentCount} chunks)` : ''}`)
                  setTimeout(() => setUploadStatus(null), 5000)
                }}
                onDeleteSuccess={(fileName) => {
                  setUploadStatus(`"${fileName}" deleted successfully`)
                  setTimeout(() => setUploadStatus(null), 5000)
                }}
              />
            </CardContent>
          </Card>

          {/* Website Crawl */}
          <Card className="glass-panel border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FiGlobe className="h-4 w-4 text-primary" />
                Crawl Website
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Add web content to your knowledge base by crawling a URL.</p>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="https://example.com/help"
                  value={crawlUrl}
                  onChange={(e) => setCrawlUrl(e.target.value)}
                  className="flex-1 h-10 text-sm bg-background/60"
                  disabled={crawling}
                />
                <Button onClick={handleCrawl} disabled={crawling || !crawlUrl.trim()} className="h-10 px-6 gap-2">
                  {crawling ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiGlobe className="h-4 w-4" />}
                  {crawling ? 'Crawling...' : 'Crawl'}
                </Button>
              </div>
              {crawlStatus && (
                <div className={`p-3 text-sm rounded-lg flex items-center gap-2 ${crawlStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-destructive/10 text-destructive border border-destructive/20'}`}>
                  {crawlStatus.type === 'success' ? <FiCheckCircle className="h-4 w-4 flex-shrink-0" /> : <FiAlertTriangle className="h-4 w-4 flex-shrink-0" />}
                  {crawlStatus.message}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Categories */}
        <div>
          <Card className="glass-panel border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="faqs" className="w-full">
                <TabsList className="w-full grid grid-cols-2 h-auto gap-1 bg-transparent p-0">
                  {CATEGORIES.map((cat) => {
                    const CatIcon = cat.icon
                    return (
                      <TabsTrigger key={cat.key} value={cat.key} className="flex items-center gap-1.5 text-xs data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-lg py-2">
                        <CatIcon className="h-3 w-3" />
                        {cat.label}
                      </TabsTrigger>
                    )
                  })}
                </TabsList>
                {CATEGORIES.map((cat) => {
                  const CatIcon = cat.icon
                  return (
                    <TabsContent key={cat.key} value={cat.key} className="mt-4">
                      <div className="p-4 rounded-lg bg-background/60 border border-border/40">
                        <div className="flex items-center gap-2 mb-2">
                          <CatIcon className="h-5 w-5 text-primary" />
                          <h3 className="text-sm font-semibold">{cat.label}</h3>
                        </div>
                        <p className="text-xs text-muted-foreground mb-3">{cat.description}</p>
                        {showSample ? (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 p-2 bg-card rounded border border-border/30">
                              <FiCheckCircle className="h-3 w-3 text-emerald-500 flex-shrink-0" />
                              <span className="text-xs">General {cat.label} document</span>
                            </div>
                            <div className="flex items-center gap-2 p-2 bg-card rounded border border-border/30">
                              <FiCheckCircle className="h-3 w-3 text-emerald-500 flex-shrink-0" />
                              <span className="text-xs">Updated {cat.label} guide</span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground italic">Upload documents above to populate this category</p>
                        )}
                      </div>
                    </TabsContent>
                  )
                })}
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
