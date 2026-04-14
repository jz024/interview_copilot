"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { MockSummaryCard, type MockSummary } from "@/components/mock-summary-card"
import { useTrack } from "@/lib/track-context"
import { cn } from "@/lib/utils"

type SessionRow = {
  id: string
  sessionType: string | null
  languageMode: string | null
  category: string | null
  status: string | null
  createdAt: Date | null
}

type MessageRow = {
  id: string
  role: string | null
  content: string | null
  createdAt: Date | null
}

type SessionPayload = {
  session: SessionRow
  messages: MessageRow[]
}

export default function MockSessionPlaceholderPage() {
  const params = useParams<{ sessionId: string }>()
  const { uiLang } = useTrack()
  const sessionId = params.sessionId
  const [data, setData] = React.useState<SessionPayload | null>(null)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState("")
  const [sending, setSending] = React.useState(false)
  const [streamingReply, setStreamingReply] = React.useState<string>("")
  const [ended, setEnded] = React.useState(false)
  const [summary, setSummary] = React.useState<MockSummary | null>(null)
  const [summarizing, setSummarizing] = React.useState(false)
  const messagesEndRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [data?.messages, streamingReply])

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch(`/api/mock/sessions/${sessionId}`)
        if (!res.ok) {
          throw new Error("Session not found")
        }
        const json = (await res.json()) as SessionPayload
        if (!cancelled) {
          setData(json)
          setEnded(json.session.status === "completed")
        }
      } catch {
        if (!cancelled) setLoadError("load_failed")
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [sessionId])

  React.useEffect(() => {
    let cancelled = false

    async function summarizeOnce() {
      if (!ended || summary || summarizing) return
      setSummarizing(true)
      try {
        const res = await fetch(`/api/mock/sessions/${sessionId}/summarize`, {
          method: "POST",
        })
        if (!res.ok) throw new Error("summarize_failed")
        const json = (await res.json()) as MockSummary
        if (!cancelled) setSummary(json)
      } catch {
        if (!cancelled) setLoadError("summarize_failed")
      } finally {
        if (!cancelled) setSummarizing(false)
      }
    }

    void summarizeOnce()
    return () => {
      cancelled = true
    }
  }, [ended, sessionId, summary, summarizing])

  async function submitMessage() {
    if (!draft.trim() || sending || ended) return

    const currentDraft = draft.trim()
    setDraft("")
    setSending(true)
    setStreamingReply("")
    setData((prev) =>
      prev
        ? {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: `local-${Date.now()}`,
                role: "user",
                content: currentDraft,
                createdAt: new Date(),
              },
            ],
          }
        : prev,
    )

    try {
      const response = await fetch("/api/mock/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userMessage: currentDraft,
        }),
      })

      if (!response.ok || !response.body) {
        throw new Error("Stream failed")
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      let finalContent = ""
      let finalFinished = false

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        const chunks = buffer.split("\n\n")
        buffer = chunks.pop() ?? ""

        for (const chunk of chunks) {
          const line = chunk
            .split("\n")
            .find((entry) => entry.startsWith("data: "))
          if (!line) continue

          const payload = JSON.parse(line.slice(6)) as {
            role: "interviewer"
            content: string
            isFinished: boolean
          }

          finalContent = payload.content
          finalFinished = payload.isFinished
          const cleanContent = payload.content.replace(/\n?\[INTERVIEW_ENDED\]\s*$/m, "")
          setStreamingReply(cleanContent)
        }
      }

      const cleanFinal = finalContent.replace(/\n?\[INTERVIEW_ENDED\]\s*$/m, "")
      setData((prev) =>
        prev
          ? {
              ...prev,
              session: {
                ...prev.session,
                status: finalFinished ? "completed" : prev.session.status,
              },
              messages: [
                ...prev.messages,
                {
                  id: `assistant-${Date.now()}`,
                  role: "interviewer",
                  content: cleanFinal,
                  createdAt: new Date(),
                },
              ],
            }
          : prev,
      )
      setStreamingReply("")
      if (finalFinished) {
        setEnded(true)
      }
    } catch {
      setLoadError("send_failed")
    } finally {
      setSending(false)
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      void submitMessage()
    }
  }

  function endInterviewEarly() {
    setEnded(true)
  }

  const roundLabel =
    data?.session.sessionType ??
    (uiLang === "zh" ? "未命名轮次" : "Unnamed round")

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href="/mock">
            {uiLang === "zh" ? "← 返回轮次选择" : "← Back to rounds"}
          </Link>
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={endInterviewEarly}
          disabled={ended}
        >
          {uiLang === "zh" ? "结束面试" : "End interview"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-md bg-muted px-2 py-1 text-xs font-medium">
              {roundLabel}
            </span>
            <span className="inline-flex rounded-md bg-muted px-2 py-1 text-xs font-medium uppercase">
              {data?.session.category ?? "—"}
            </span>
          </div>
          <CardTitle>
            {uiLang === "zh" ? "模拟面试会话" : "Mock interview session"}
          </CardTitle>
          <CardDescription className="font-mono text-xs">{sessionId}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {loadError && (
            <p className="text-destructive">
              {loadError === "send_failed"
                ? uiLang === "zh"
                  ? "发送失败，请稍后重试。"
                  : "Message send failed. Please try again."
                : uiLang === "zh"
                  ? "无法加载会话，请确认链接有效。"
                  : "Could not load this session."}
            </p>
          )}
          <div className="h-[460px] space-y-3 overflow-y-auto rounded-lg border bg-muted/20 p-4">
            {data?.messages.map((message) => {
              const isInterviewer = message.role === "interviewer"
              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex",
                    isInterviewer ? "justify-start" : "justify-end",
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
                      isInterviewer
                        ? "bg-muted text-foreground"
                        : "bg-primary text-primary-foreground",
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              )
            })}

            {streamingReply && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed text-foreground shadow-sm">
                  {streamingReply}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {ended && (
            <>
              {summary ? (
                <MockSummaryCard
                  sessionId={sessionId}
                  summary={summary}
                  uiLang={uiLang}
                />
              ) : (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  {summarizing
                    ? uiLang === "zh"
                      ? "正在生成总评摘要…"
                      : "Generating summary…"
                    : uiLang === "zh"
                      ? "面试已结束，正在准备总评摘要。"
                      : "Interview ended. Preparing summary."}
                </div>
              )}
            </>
          )}

          <div className="space-y-2 rounded-lg border p-3">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending || ended}
              rows={4}
              className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
              placeholder={
                uiLang === "zh"
                  ? "输入你的回答。Enter 发送，Shift+Enter 换行。"
                  : "Type your answer. Press Enter to send, Shift+Enter for a new line."
              }
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {uiLang === "zh"
                  ? "Interviewer 在左，用户在右。"
                  : "Interviewer on the left, user on the right."}
              </p>
              <Button
                type="button"
                onClick={() => void submitMessage()}
                disabled={sending || ended || !draft.trim()}
              >
                {sending
                  ? uiLang === "zh"
                    ? "发送中…"
                    : "Sending…"
                  : uiLang === "zh"
                    ? "发送"
                    : "Send"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
