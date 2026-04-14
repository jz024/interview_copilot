"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useTrack, type InterviewTrack } from "@/lib/track-context"
import type { MockInterviewMarket } from "@/lib/prompts"

type RoundDefinition = {
  sessionType: string
  market: MockInterviewMarket
  titleZh: string
  titleEn: string
  descZh: string
  descEn: string
  durationZh: string
  durationEn: string
}

const CN_ROUNDS: RoundDefinition[] = [
  {
    sessionType: "technical_coding",
    market: "cn",
    titleZh: "技术面：八股 + Coding",
    titleEn: "Technical: theory + coding",
    descZh: "八股基础与编码思路结合，适合作为第一场热身。",
    descEn: "Theory-style questions plus coding discussion — good first round.",
    durationZh: "约 20–30 分钟",
    durationEn: "~20–30 minutes",
  },
  {
    sessionType: "resume_deepdive",
    market: "cn",
    titleZh: "简历面：项目 deep dive",
    titleEn: "Resume deep dive",
    descZh: "围绕项目经历追问，穿插少量技术细节。",
    descEn: "Project deep dive with light technical follow-ups.",
    durationZh: "约 25–35 分钟",
    durationEn: "~25–35 minutes",
  },
  {
    sessionType: "hr_behavioral",
    market: "cn",
    titleZh: "HR / 行为面",
    titleEn: "HR / behavioral (light)",
    descZh: "行为与动机类问题，强度相对轻量。",
    descEn: "Motivation and soft-skill prompts — lighter intensity.",
    durationZh: "约 15–25 分钟",
    durationEn: "~15–25 minutes",
  },
]

const EN_ROUNDS: RoundDefinition[] = [
  {
    sessionType: "technical_resume",
    market: "en",
    titleZh: "Technical + 简历",
    titleEn: "Technical + resume",
    descZh: "技术概念与简历项目混合深挖。",
    descEn: "Mixed technical concepts and resume storytelling.",
    durationZh: "约 25–35 分钟",
    durationEn: "~25–35 minutes",
  },
  {
    sessionType: "coding",
    market: "en",
    titleZh: "Coding 专项",
    titleEn: "Coding round",
    descZh: "算法 / 实现思路与讲解为主。",
    descEn: "Algorithms and clear communication of your approach.",
    durationZh: "约 30–40 分钟",
    durationEn: "~30–40 minutes",
  },
  {
    sessionType: "behavioral",
    market: "en",
    titleZh: "Behavioral（STAR）",
    titleEn: "Behavioral (STAR)",
    descZh: "独立行为面，STAR 结构化回答。",
    descEn: "Dedicated behavioral round using STAR.",
    durationZh: "约 25–35 分钟",
    durationEn: "~25–35 minutes",
  },
]

function roundsForGlobalTrack(track: InterviewTrack): {
  cn: RoundDefinition[]
  en: RoundDefinition[]
} {
  if (track === "cn") return { cn: CN_ROUNDS, en: [] }
  if (track === "en") return { cn: [], en: EN_ROUNDS }
  return { cn: CN_ROUNDS, en: EN_ROUNDS }
}

export default function MockInterviewStartPage() {
  const router = useRouter()
  const { track: globalTrack, uiLang } = useTrack()
  const [busyType, setBusyType] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const { cn, en } = roundsForGlobalTrack(globalTrack)

  async function startRound(round: RoundDefinition) {
    setError(null)
    setBusyType(round.sessionType)
    try {
      const languageMode = uiLang
      const response = await fetch("/api/mock/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionType: round.sessionType,
          track: round.market,
          languageMode,
        }),
      })

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string }
        throw new Error(payload.error ?? "Request failed")
      }

      const data = (await response.json()) as { sessionId: string }
      router.push(`/mock/${data.sessionId}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start session")
    } finally {
      setBusyType(null)
    }
  }

  function RoundGrid({ rounds }: { rounds: RoundDefinition[] }) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rounds.map((round) => (
          <Card key={round.sessionType} className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-base">
                {uiLang === "zh" ? round.titleZh : round.titleEn}
              </CardTitle>
              <CardDescription className="text-pretty">
                {uiLang === "zh" ? round.descZh : round.descEn}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <p className="text-xs text-muted-foreground">
                {uiLang === "zh" ? "预估时长：" : "Estimated: "}
                {uiLang === "zh" ? round.durationZh : round.durationEn}
              </p>
            </CardContent>
            <CardFooter className="justify-end border-t bg-transparent pt-4">
              <Button
                type="button"
                disabled={busyType !== null}
                onClick={() => startRound(round)}
              >
                {busyType === round.sessionType
                  ? uiLang === "zh"
                    ? "创建中…"
                    : "Starting…"
                  : uiLang === "zh"
                    ? "开始"
                    : "Start"}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-6 py-8">
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {uiLang === "zh" ? "开始模拟面试" : "Start mock interview"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {uiLang === "zh"
            ? "按面试轮次选择一场；会话语言与界面语言一致，可在 Dashboard 顶部切换。"
            : "Pick a round type. Session language follows your UI language; switch it from the Dashboard banner."}
        </p>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
      </header>

      {cn.length > 0 && (
        <section className="space-y-3">
          {globalTrack === "both" && (
            <h2 className="text-sm font-semibold text-muted-foreground">
              {uiLang === "zh" ? "中文岗轮次" : "China-market rounds"}
            </h2>
          )}
          <RoundGrid rounds={cn} />
        </section>
      )}

      {en.length > 0 && (
        <section className="space-y-3">
          {globalTrack === "both" && (
            <h2 className="text-sm font-semibold text-muted-foreground">
              {uiLang === "zh" ? "英文岗轮次" : "English-market rounds"}
            </h2>
          )}
          <RoundGrid rounds={en} />
        </section>
      )}
    </div>
  )
}
