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
import { useTrack } from "@/lib/track-context"
import type { MockReport } from "@/app/api/mock/sessions/[sessionId]/report/route"
import { cn } from "@/lib/utils"

export default function MockReportPlaceholderPage() {
  const params = useParams<{ sessionId: string }>()
  const { uiLang } = useTrack()
  const sessionId = params.sessionId
  const [report, setReport] = React.useState<MockReport | null>(null)
  const [transcript, setTranscript] = React.useState<
    Array<{ id: string; role: string | null; content: string | null; createdAt: string | null }>
  >([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)

        const [sessionRes, reportRes] = await Promise.all([
          fetch(`/api/mock/sessions/${sessionId}`),
          fetch(`/api/mock/sessions/${sessionId}/report`, { method: "POST" }),
        ])

        if (!sessionRes.ok) throw new Error("session_load_failed")
        if (!reportRes.ok) throw new Error("report_load_failed")

        const sessionJson = (await sessionRes.json()) as {
          messages: Array<{
            id: string
            role: string | null
            content: string | null
            createdAt: string | null
          }>
        }
        const reportJson = (await reportRes.json()) as MockReport

        if (!cancelled) {
          setTranscript(sessionJson.messages)
          setReport(reportJson)
        }
      } catch {
        if (!cancelled) setError("load_failed")
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [sessionId])

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/mock/${sessionId}`}>
            {uiLang === "zh" ? "← 返回对话" : "← Back to chat"}
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{uiLang === "zh" ? "详细报告" : "Detailed report"}</CardTitle>
          <CardDescription className="font-mono text-xs">{sessionId}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <p className="text-sm text-destructive">
              {uiLang === "zh" ? "加载失败，请稍后重试。" : "Failed to load. Please retry."}
            </p>
          )}

          {loading && (
            <p className="text-sm text-muted-foreground">
              {uiLang === "zh" ? "加载中…" : "Loading…"}
            </p>
          )}

          {report && (
            <div className="space-y-5">
              <section className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium">
                    {uiLang === "zh" ? "总分" : "Overall score"}
                  </p>
                  <p className="text-sm font-semibold tabular-nums">
                    {report.overallScore.toFixed(1)}/10
                  </p>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  {Object.entries(report.dimensionScores).map(([k, v]) => (
                    <div key={k} className="rounded-lg border bg-muted/20 px-3 py-2">
                      <p className="text-xs text-muted-foreground">{k}</p>
                      <p className="text-sm font-medium tabular-nums">{v.toFixed(1)}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    {uiLang === "zh" ? "亮点" : "Highlights"}
                  </p>
                  <ul className="space-y-1 text-sm">
                    {report.highlights.map((item) => (
                      <li key={item} className="rounded-md bg-emerald-500/10 px-2 py-1">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-orange-700 dark:text-orange-300">
                    {uiLang === "zh" ? "待改进" : "Improvements"}
                  </p>
                  <ul className="space-y-1 text-sm">
                    {report.improvements.map((item) => (
                      <li key={item} className="rounded-md bg-orange-500/10 px-2 py-1">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <section className="space-y-2">
                <p className="text-sm font-medium">
                  {uiLang === "zh" ? "逐条点评（mock）" : "Per-answer notes (mock)"}
                </p>
                <div className="space-y-2">
                  {report.perAnswerNotes.map((note) => (
                    <div key={note.userMessageId} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-muted-foreground">
                          {uiLang === "zh" ? "回答评分" : "Answer score"}
                        </p>
                        <p className="text-xs font-medium tabular-nums">
                          {note.score.toFixed(1)}/10
                        </p>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{note.note}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-2">
                <p className="text-sm font-medium">
                  {uiLang === "zh" ? "改进建议" : "Suggested next step"}
                </p>
                <p className="text-sm text-muted-foreground">{report.suggestedNextStep}</p>
                <p className="text-xs text-muted-foreground">
                  {uiLang === "zh"
                    ? "已将弱项写入 review_queue（mock user，无 userId）。"
                    : "Weak topics were written into review_queue (mock user, userId null)."}
                </p>
              </section>

              <details className="rounded-lg border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  {uiLang === "zh" ? "完整对话记录" : "Full transcript"}
                </summary>
                <div className="mt-3 space-y-2">
                  {transcript.map((m) => {
                    const isInterviewer = m.role === "interviewer"
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex",
                          isInterviewer ? "justify-start" : "justify-end",
                        )}
                      >
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed",
                            isInterviewer
                              ? "bg-muted text-foreground"
                              : "bg-primary text-primary-foreground",
                          )}
                        >
                          {m.content}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </details>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
