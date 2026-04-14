"use client"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { TrackModeBanner } from "@/components/track-mode-banner"
import { RecentMockSessions } from "@/components/recent-mock-sessions"
import { useTrack } from "@/lib/track-context"

const MOCK_TODAY_REVIEW = 3

const MOCK_RECENT = [
  {
    title: "Redis: RDB vs AOF",
    topic: "Redis",
    language: "ZH + EN",
    practicedAt: "Today 10:20",
  },
  {
    title: "Two Sum — approach & complexity",
    topic: "Algorithms",
    language: "EN",
    practicedAt: "Yesterday",
  },
  {
    title: "STAR: disagreeing with your manager",
    topic: "Behavioral",
    language: "ZH + EN",
    practicedAt: "Last Monday",
  },
] as const

const MOCK_MASTERY = [
  { topic: "System Design", labelZh: "系统设计", percent: 62 },
  { topic: "Databases", labelZh: "数据库", percent: 48 },
  { topic: "Behavioral (STAR)", labelZh: "行为面试", percent: 71 },
  { topic: "Algorithms", labelZh: "算法", percent: 55 },
] as const

/** Map percent to Tailwind width classes (no inline styles) */
const WIDTH_STEP_CLASS = [
  "w-0",
  "w-[10%]",
  "w-[20%]",
  "w-[30%]",
  "w-[40%]",
  "w-[50%]",
  "w-[60%]",
  "w-[70%]",
  "w-[80%]",
  "w-[90%]",
  "w-full",
] as const

function percentToWidthClass(percent: number): (typeof WIDTH_STEP_CLASS)[number] {
  const clamped = Math.max(0, Math.min(100, percent))
  const idx = Math.round(clamped / 10)
  return WIDTH_STEP_CLASS[idx] ?? "w-0"
}

const MOCK_NEXT_STEP =
  "Finish one system-design prompt (short URL / caching), summarize trade-offs in English, and add misses to the Review queue."

export default function DashboardPage() {
  const { uiLang } = useTrack()

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-6 py-8">
      <TrackModeBanner />

      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Overview of review and practice (static mock data for now).
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Due today</CardTitle>
            <CardDescription>Review queue · due today</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-4xl font-semibold tabular-nums">
              {MOCK_TODAY_REVIEW}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Items suggested for review before end of day.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recommended next step</CardTitle>
            <CardDescription>Based on weak topics and recent practice</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-foreground/90">
              {MOCK_NEXT_STEP}
            </p>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recent practice</CardTitle>
          <CardDescription>Recent attempts (mock)</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y rounded-lg border">
            {MOCK_RECENT.map((row) => (
              <li
                key={row.title}
                className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{row.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.topic} · {row.language}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground sm:text-right">
                  {row.practicedAt}
                </p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{uiLang === "zh" ? "最近模拟面试" : "Recent mock interviews"}</CardTitle>
          <CardDescription>
            {uiLang === "zh"
              ? "最近 3 条 session（来自数据库）"
              : "Last 3 sessions (from the database)"}
          </CardDescription>
        </CardHeader>
        <RecentMockSessions uiLang={uiLang} />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Topic mastery</CardTitle>
          <CardDescription>Per-topic mastery (illustrative bars)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {MOCK_MASTERY.map((row) => (
            <div key={row.topic} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">
                  {row.topic}
                  <span className="ml-2 font-normal text-muted-foreground">
                    {row.labelZh}
                  </span>
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {row.percent}%
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={row.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${row.topic} mastery ${row.percent} percent`}
              >
                <div
                  className={`h-full rounded-full bg-primary transition-all ${percentToWidthClass(row.percent)}`}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
