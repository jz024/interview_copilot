"use client"

import Link from "next/link"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { InterviewTrack, UILanguage } from "@/lib/track-context"

export type QuestionListItem = {
  id: string
  category: "technical" | "behavioral" | "coding"
  topic: string
  difficulty: "easy" | "medium" | "hard"
  targetMarket: InterviewTrack
  promptZh?: string
  promptEn?: string
  lastPracticedAt?: string
  masteryScore?: number
}

type QuestionCardProps = {
  question: QuestionListItem
  uiLang: UILanguage
  categoryLabel: string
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

function getTitle(question: QuestionListItem, uiLang: UILanguage): string {
  if (uiLang === "zh") {
    return question.promptZh ?? question.promptEn ?? "Untitled question"
  }
  return question.promptEn ?? question.promptZh ?? "Untitled question"
}

const DIFFICULTY_STYLE: Record<QuestionListItem["difficulty"], string> = {
  easy: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  hard: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
}

const MARKET_STYLE: Record<InterviewTrack, string> = {
  cn: "bg-red-500/10 text-red-700 dark:text-red-300",
  en: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  both: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
}

const MARKET_LABEL: Record<InterviewTrack, string> = {
  cn: "CN",
  en: "EN",
  both: "BOTH",
}

function Badge({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-1 text-[11px] font-medium",
        className,
      )}
    >
      {label}
    </span>
  )
}

export function QuestionCard({ question, uiLang, categoryLabel }: QuestionCardProps) {
  const title = getTitle(question, uiLang)

  return (
    <Card className="h-full">
      <CardHeader className="space-y-2">
        <CardTitle className="line-clamp-2 text-base">{title}</CardTitle>
        <CardDescription>{question.topic}</CardDescription>
        <div className="flex flex-wrap gap-1.5">
          <Badge label={categoryLabel} className="bg-muted text-foreground" />
          <Badge
            label={question.difficulty.toUpperCase()}
            className={DIFFICULTY_STYLE[question.difficulty]}
          />
          <Badge
            label={`Market: ${MARKET_LABEL[question.targetMarket]}`}
            className={MARKET_STYLE[question.targetMarket]}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          {uiLang === "zh" ? "上次练习：" : "Last practice:"}{" "}
          {question.lastPracticedAt ?? (uiLang === "zh" ? "暂无记录" : "No attempts yet")}
        </p>

        {typeof question.masteryScore === "number" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{uiLang === "zh" ? "掌握度" : "Mastery"}</span>
              <span>{question.masteryScore}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full bg-primary transition-all",
                  percentToWidthClass(question.masteryScore),
                )}
              />
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="justify-end bg-transparent p-4 pt-0">
        <Link
          href={`/practice/${question.id}`}
          className="inline-flex h-8 items-center rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted"
        >
          {uiLang === "zh" ? "进入练习" : "Start practice"}
        </Link>
      </CardFooter>
    </Card>
  )
}
