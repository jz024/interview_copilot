"use client"

import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { UILanguage } from "@/lib/track-context"
import { cn } from "@/lib/utils"

export type MockSummary = {
  overallScore: number
  highlights: string[]
  improvements: string[]
}

type MockSummaryCardProps = {
  sessionId: string
  summary: MockSummary
  uiLang: UILanguage
}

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

export function MockSummaryCard({ sessionId, summary, uiLang }: MockSummaryCardProps) {
  const percent = Math.round((summary.overallScore / 10) * 100)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{uiLang === "zh" ? "面试结束" : "Interview ended"}</CardTitle>
        <CardDescription>
          {uiLang === "zh"
            ? "这是 mock 总评摘要（Phase 3）；详细报告将在下一步完善。"
            : "Mock summary (Phase 3). The detailed report page will be expanded next."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-medium">
              {uiLang === "zh" ? "整体表现" : "Overall"}
            </p>
            <p className="text-sm font-semibold tabular-nums">
              {summary.overallScore.toFixed(1)}/10
            </p>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full bg-primary transition-all",
                percentToWidthClass(percent),
              )}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
              {uiLang === "zh" ? "亮点" : "Highlights"}
            </p>
            <ul className="space-y-1 text-sm">
              {summary.highlights.slice(0, 3).map((item) => (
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
              {summary.improvements.slice(0, 3).map((item) => (
                <li key={item} className="rounded-md bg-orange-500/10 px-2 py-1">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
      <CardFooter className="justify-end border-t bg-transparent pt-4">
        <Button asChild>
          <Link href={`/mock/${sessionId}/report`}>
            {uiLang === "zh" ? "查看详细报告" : "View detailed report"}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
