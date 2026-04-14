"use client"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { UILanguage } from "@/lib/track-context"
import { cn } from "@/lib/utils"

export type EvaluateResponse = {
  totalScore: number
  rubricScores: Record<string, number>
  strengths: string[]
  weaknesses: string[]
  suggestedNextStep: string
  betterAnswer: string
}

type FeedbackPanelProps = {
  feedback: EvaluateResponse
  uiLang: UILanguage
  onAddToReview: () => void
  onNextQuestion: () => void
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

function titleCaseDimension(raw: string): string {
  return raw
    .split("_")
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(" ")
}

export function FeedbackPanel({
  feedback,
  uiLang,
  onAddToReview,
  onNextQuestion,
}: FeedbackPanelProps) {
  const scorePercent = Math.round((feedback.totalScore / 10) * 100)

  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle>{uiLang === "zh" ? "AI 反馈" : "AI Feedback"}</CardTitle>
        <CardDescription>
          {uiLang === "zh"
            ? "基于当前回答的 mock 评分与建议"
            : "Mock scoring and suggestions for this answer"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <section className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {uiLang === "zh" ? "总分 (10 分制)" : "Total score (out of 10)"}
          </p>
          <p className="text-4xl font-semibold tabular-nums">{feedback.totalScore}</p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full bg-primary transition-all",
                percentToWidthClass(scorePercent),
              )}
            />
          </div>
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium">
            {uiLang === "zh" ? "Rubric 维度得分" : "Rubric scores"}
          </p>
          <div className="space-y-2">
            {Object.entries(feedback.rubricScores).map(([dimension, score]) => {
              const percent = Math.round((score / 10) * 100)
              return (
                <div key={dimension} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {titleCaseDimension(dimension)}
                    </span>
                    <span className="tabular-nums">{score}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full bg-primary/80",
                        percentToWidthClass(percent),
                      )}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
            {uiLang === "zh" ? "Strengths" : "Strengths"}
          </p>
          <ul className="space-y-1 text-sm">
            {feedback.strengths.map((item) => (
              <li key={item} className="rounded-md bg-emerald-500/10 px-2 py-1">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium text-orange-700 dark:text-orange-300">
            {uiLang === "zh" ? "Weaknesses" : "Weaknesses"}
          </p>
          <ul className="space-y-1 text-sm">
            {feedback.weaknesses.map((item) => (
              <li key={item} className="rounded-md bg-orange-500/10 px-2 py-1">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-1">
          <p className="text-sm font-medium">
            {uiLang === "zh" ? "建议下一步" : "Suggested next step"}
          </p>
          <p className="text-sm text-muted-foreground">{feedback.suggestedNextStep}</p>
        </section>

        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-medium">
            {uiLang === "zh" ? "更优参考答案" : "Better answer"}
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {feedback.betterAnswer}
          </p>
        </details>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" onClick={onAddToReview}>
            {uiLang === "zh" ? "加入复习队列" : "Add to review queue"}
          </Button>
          <Button type="button" onClick={onNextQuestion}>
            {uiLang === "zh" ? "下一题" : "Next question"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
