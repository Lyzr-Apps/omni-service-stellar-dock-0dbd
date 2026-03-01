'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  FiPhone,
  FiPhoneOff,
  FiMic,
  FiMicOff,
  FiLoader,
  FiClock,
  FiUser,
  FiCheckCircle,
} from 'react-icons/fi'

interface VoiceMonitorSectionProps {
  showSample: boolean
  onAgentCall: (id: string | null) => void
}

interface TranscriptEntry {
  role: string
  text: string
}

const VOICE_AGENT_ID = '69a38a7403b0071c99839cde'

const SAMPLE_CALL_LOG = [
  { id: 1, customer: 'Robert Taylor', duration: '4:23', status: 'Completed', time: '1:15 PM', summary: 'Order tracking inquiry - resolved' },
  { id: 2, customer: 'Amanda Garcia', duration: '6:12', status: 'Completed', time: '12:40 PM', summary: 'Return request initiated' },
  { id: 3, customer: 'Chris Lee', duration: '2:45', status: 'Escalated', time: '11:55 AM', summary: 'Technical issue - transferred to specialist' },
  { id: 4, customer: 'Patricia Wilson', duration: '3:08', status: 'Completed', time: '11:20 AM', summary: 'Account password reset' },
]

export default function VoiceMonitorSection({ showSample, onAgentCall }: VoiceMonitorSectionProps) {
  const [callActive, setCallActive] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [isAgentThinking, setIsAgentThinking] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [callError, setCallError] = useState<string | null>(null)

  const wsRef = useRef<WebSocket | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const playAudioCtxRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const isMutedRef = useRef(false)
  const nextPlayTimeRef = useRef(0)
  const transcriptEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [transcript])

  useEffect(() => {
    return () => {
      endCall()
    }
  }, [])

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const startCall = useCallback(async () => {
    setCallError(null)
    setConnecting(true)
    setTranscript([])
    setCallDuration(0)
    nextPlayTimeRef.current = 0

    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })

      if (!res.ok) {
        throw new Error(`Session start failed: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data.wsUrl
      const sampleRate = data.audioConfig?.sampleRate || 24000

      if (!wsUrl) throw new Error('No WebSocket URL received')

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const audioCtx = new AudioContext({ sampleRate })
      audioCtxRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)
      const processor = audioCtx.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      const silentGain = audioCtx.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioCtx.destination)
      source.connect(processor)
      processor.connect(silentGain)

      processor.onaudioprocess = (e) => {
        if (ws.readyState === WebSocket.OPEN && !isMutedRef.current) {
          const float32 = e.inputBuffer.getChannelData(0)
          const int16 = new Int16Array(float32.length)
          for (let i = 0; i < float32.length; i++) {
            int16[i] = Math.max(-32768, Math.min(32767, Math.floor(float32[i] * 32768)))
          }
          const uint8 = new Uint8Array(int16.buffer)
          let binary = ''
          for (let i = 0; i < uint8.length; i++) {
            binary += String.fromCharCode(uint8[i])
          }
          const base64 = btoa(binary)
          ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
        }
      }

      const playCtx = new AudioContext({ sampleRate })
      playAudioCtxRef.current = playCtx

      ws.onopen = () => {
        setCallActive(true)
        setConnecting(false)
        onAgentCall(VOICE_AGENT_ID)
        timerRef.current = setInterval(() => {
          setCallDuration((prev) => prev + 1)
        }, 1000)
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'audio' && msg.audio) {
            const binaryStr = atob(msg.audio)
            const bytes = new Uint8Array(binaryStr.length)
            for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i)
            const int16Data = new Int16Array(bytes.buffer)
            const float32Data = new Float32Array(int16Data.length)
            for (let i = 0; i < int16Data.length; i++) float32Data[i] = int16Data[i] / 32768

            const buffer = playCtx.createBuffer(1, float32Data.length, sampleRate)
            buffer.getChannelData(0).set(float32Data)
            const sourceNode = playCtx.createBufferSource()
            sourceNode.buffer = buffer
            sourceNode.connect(playCtx.destination)

            const now = playCtx.currentTime
            const startTime = Math.max(now, nextPlayTimeRef.current)
            sourceNode.start(startTime)
            nextPlayTimeRef.current = startTime + buffer.duration
          } else if (msg.type === 'transcript') {
            setTranscript((prev) => [...prev, { role: msg.role || 'agent', text: msg.text || '' }])
            setIsAgentThinking(false)
          } else if (msg.type === 'thinking') {
            setIsAgentThinking(true)
          } else if (msg.type === 'clear') {
            setIsAgentThinking(false)
          } else if (msg.type === 'error') {
            setCallError(msg.message || 'Voice error occurred')
          }
        } catch {
          // ignore parse errors
        }
      }

      ws.onerror = () => {
        setCallError('WebSocket connection error')
        endCall()
      }

      ws.onclose = () => {
        if (callActive) {
          endCall()
        }
      }
    } catch (err) {
      setCallError(err instanceof Error ? err.message : 'Failed to start call')
      setConnecting(false)
    }
  }, [])

  const endCall = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    if (playAudioCtxRef.current) {
      playAudioCtxRef.current.close()
      playAudioCtxRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    nextPlayTimeRef.current = 0
    setCallActive(false)
    setConnecting(false)
    setIsAgentThinking(false)
    onAgentCall(null)
  }, [onAgentCall])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Voice Monitor</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage live voice calls with AI assistance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Call Control Panel */}
        <Card className="glass-panel border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <FiPhone className="h-4 w-4 text-primary" />
              Live Call
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status Indicator */}
            <div className="text-center py-6">
              <div className={`h-24 w-24 mx-auto rounded-full flex items-center justify-center mb-4 transition-all duration-500 ${callActive ? 'bg-emerald-100 shadow-lg shadow-emerald-200/50' : connecting ? 'bg-amber-100 animate-pulse' : 'bg-muted'}`}>
                {callActive ? (
                  <FiPhone className="h-10 w-10 text-emerald-600" />
                ) : connecting ? (
                  <FiLoader className="h-10 w-10 text-amber-600 animate-spin" />
                ) : (
                  <FiPhone className="h-10 w-10 text-muted-foreground" />
                )}
              </div>
              {callActive && (
                <>
                  <Badge variant="outline" className="mb-2 bg-emerald-50 text-emerald-700 border-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse inline-block" />
                    Call Active
                  </Badge>
                  <p className="text-2xl font-mono font-semibold text-foreground">{formatDuration(callDuration)}</p>
                </>
              )}
              {connecting && <p className="text-sm text-amber-600 font-medium">Connecting...</p>}
              {!callActive && !connecting && <p className="text-sm text-muted-foreground">No active call</p>}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              {!callActive && !connecting ? (
                <Button onClick={startCall} className="h-12 px-8 gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white">
                  <FiPhone className="h-5 w-5" />
                  Start Call
                </Button>
              ) : (
                <>
                  <Button variant="outline" size="lg" onClick={() => setIsMuted(!isMuted)} className={`h-12 w-12 rounded-full p-0 ${isMuted ? 'bg-red-50 border-red-200 text-red-600' : ''}`} disabled={connecting}>
                    {isMuted ? <FiMicOff className="h-5 w-5" /> : <FiMic className="h-5 w-5" />}
                  </Button>
                  <Button variant="destructive" size="lg" onClick={endCall} className="h-12 px-8 gap-2 rounded-full">
                    <FiPhoneOff className="h-5 w-5" />
                    End Call
                  </Button>
                </>
              )}
            </div>

            {callError && (
              <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-lg text-center">{callError}</div>
            )}

            {isAgentThinking && callActive && (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <FiLoader className="h-4 w-4 animate-spin" />
                Agent is thinking...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Live Transcript */}
        <Card className="glass-panel border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Live Transcript</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[360px]">
              {transcript.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-center">
                  <FiMic className="h-8 w-8 text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">{callActive ? 'Waiting for conversation...' : 'Start a call to see the live transcript'}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transcript.map((entry, i) => (
                    <div key={i} className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${entry.role === 'user' ? 'bg-primary/10 text-foreground' : 'bg-muted text-foreground'}`}>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <FiUser className="h-3 w-3" />
                          <span className="text-xs font-medium capitalize">{entry.role === 'user' ? 'Customer' : 'Agent'}</span>
                        </div>
                        <p>{entry.text}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={transcriptEndRef} />
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Call History */}
      {showSample && (
        <Card className="glass-panel border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <FiClock className="h-4 w-4 text-muted-foreground" />
              Recent Calls
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SAMPLE_CALL_LOG.map((call) => (
                <div key={call.id} className="p-3 rounded-lg bg-background/60 border border-border/40">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
                        <FiUser className="h-3 w-3 text-primary" />
                      </div>
                      <span className="text-sm font-medium">{call.customer}</span>
                    </div>
                    <Badge variant={call.status === 'Escalated' ? 'destructive' : 'secondary'} className="text-xs">{call.status}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground ml-9">{call.summary}</p>
                  <div className="flex items-center gap-3 mt-2 ml-9">
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><FiClock className="h-3 w-3" />{call.duration}</span>
                    <span className="text-xs text-muted-foreground">{call.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {!showSample && !callActive && (
        <div className="flex items-center justify-center h-24">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Enable sample data to see call history, or start a live call above</p>
          </div>
        </div>
      )}
    </div>
  )
}
