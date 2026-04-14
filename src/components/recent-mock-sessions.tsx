"use client"

import * as React from "react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import type { UILanguage } from "@/lib/track-context"

type RecentSession = {
  id: string
  sessionType: string | null
  category: string | null
  languageMode: string | null
  status: string | null
  finalScore: number | null
  createdAt: string | null
}

export function RecentMockSessions({ uiLang }: { uiLang: UILanguage }) {
  const [sessions, setSessions] = React.useState<RecentSession[]>([])
  const [error, setError] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const res = await fetch("/api/mock/sessions/recent?limit=3")
        if (!res.ok) throw new Error("load_failed")
        const json = (await res.json()) as { sessions: RecentSession[] }
        if (!cancelled) setSessions(json.sessions)
      } catch {
        if (!cancelled) setError(true)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <CardContent>
      {error && (
        <p className="text-sm text-muted-foreground">
          {uiLang === "zh"
            ? "无法加载最近的 mock sessions。"
            : "Could not load recent mock sessions."}
        </p>
      )}
      {!error && sessions.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {uiLang === "zh"
            ? "暂无 mock session。去 Mock Interview 开始一场吧。"
            : "No mock sessions yet. Start one from Mock Interview."}
        </p>
      )}
      {sessions.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {sessions.map((s) => (
            <li
              key={s.id}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium">
                  {s.sessionType ?? "—"}{" "}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {String(s.category ?? "").toUpperCase() || "—"} ·{" "}
                    {String(s.languageMode ?? "").toUpperCase() || "—"}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {uiLang === "zh" ? "得分：" : "Score:"}{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {s.finalScore?.toFixed(1) ?? "—"}
                  </span>{" "}
                  · {uiLang === "zh" ? "状态：" : "Status:"} {s.status ?? "—"}
                </p>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link href={`/mock/${s.id}/report`}>
                  {uiLang === "zh" ? "查看报告" : "View report"}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </CardContent>
  )
}

