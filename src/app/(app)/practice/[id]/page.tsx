"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"

import { FeedbackPanel, type EvaluateResponse } from "@/components/feedback-panel"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useTrack } from "@/lib/track-context"

type PracticeQuestion = {
  id: string
  promptZh?: string
  promptEn?: string
  guidanceZh?: string
  guidanceEn?: string
}

const QUESTION_SET: PracticeQuestion[] = [
  {
    id: "b0000001-0000-4000-8000-000000000001",
    promptZh: "请解释 Redis 的缓存击穿、雪崩和穿透，并给出应对策略。",
    promptEn: "Explain cache breakdown, avalanche, and penetration in Redis.",
    guidanceZh:
      "建议先定义三类问题，再说明各自的触发条件与治理方案，例如互斥锁、随机过期、布隆过滤器。",
    guidanceEn:
      "Define each failure mode first, then explain triggers and mitigations such as mutex locks, TTL jitter, and Bloom filters.",
  },
  {
    id: "b0000001-0000-4000-8000-000000000004",
    promptZh: "REST 与 GraphQL 的核心差异是什么？请给出选型建议。",
    promptEn:
      "Compare REST and GraphQL, then explain when you would choose each.",
    guidanceZh:
      "可以从数据获取粒度、缓存策略、后端复杂度、团队协作成本几个维度比较。",
    guidanceEn:
      "Compare data-fetching granularity, caching model, backend complexity, and team workflow.",
  },
]

function getQuestionById(id: string): PracticeQuestion {
  return QUESTION_SET.find((q) => q.id === id) ?? QUESTION_SET[0]
}

export default function PracticePage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { uiLang } = useTrack()
  const [answerLanguage, setAnswerLanguage] = React.useState<"zh" | "en">("zh")
  const [answer, setAnswer] = React.useState("")
  const [isSubmitting, setSubmitting] = React.useState(false)
  const [feedback, setFeedback] = React.useState<EvaluateResponse | null>(null)
  const [notice, setNotice] = React.useState<string>("")
  const id = params.id
  const question = getQuestionById(id)

  const prompt =
    uiLang === "zh"
      ? question.promptZh ?? question.promptEn ?? "Question unavailable."
      : question.promptEn ?? question.promptZh ?? "Question unavailable."

  const guidance =
    uiLang === "zh"
      ? question.guidanceZh ?? question.guidanceEn ?? ""
      : question.guidanceEn ?? question.guidanceZh ?? ""

  async function submitAnswer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice("")
    if (!answer.trim()) {
      setNotice(uiLang === "zh" ? "请先输入回答内容。" : "Please enter your answer first.")
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: id,
          answer,
          answerLanguage,
        }),
      })

      if (!response.ok) {
        throw new Error("Evaluation request failed")
      }

      const data = (await response.json()) as EvaluateResponse
      setFeedback(data)
    } catch {
      setNotice(
        uiLang === "zh"
          ? "提交失败，请稍后重试。"
          : "Submission failed. Please try again.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleNextQuestion() {
    const currentIndex = QUESTION_SET.findIndex((q) => q.id === id)
    const next = QUESTION_SET[(currentIndex + 1) % QUESTION_SET.length]
    router.push(`/practice/${next.id}`)
    setAnswer("")
    setFeedback(null)
    setNotice("")
  }

  function handleAddToReview() {
    setNotice(
      uiLang === "zh"
        ? "已加入复习队列（mock）。"
        : "Added to review queue (mock).",
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <form onSubmit={submitAnswer} className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{uiLang === "zh" ? "Practice" : "Practice"}</CardTitle>
              <p className="text-xs text-muted-foreground">
                Question ID: <span className="font-mono">{id}</span>
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed">
                {prompt}
              </div>

              <details className="rounded-lg border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  {uiLang === "zh" ? "查看 Guidance" : "Show guidance"}
                </summary>
                <p className="mt-2 text-sm text-muted-foreground">{guidance}</p>
              </details>

              <div className="space-y-2">
                <p className="text-sm font-medium">
                  {uiLang === "zh" ? "答题语言" : "Answer language"}
                </p>
                <div className="inline-flex rounded-lg border bg-background p-0.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={answerLanguage === "zh" ? "secondary" : "ghost"}
                    className="h-8 px-3 text-xs"
                    onClick={() => setAnswerLanguage("zh")}
                  >
                    中文
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={answerLanguage === "en" ? "secondary" : "ghost"}
                    className="h-8 px-3 text-xs"
                    onClick={() => setAnswerLanguage("en")}
                  >
                    English
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="answer" className="text-sm font-medium">
                  {uiLang === "zh" ? "你的回答" : "Your answer"}
                </label>
                <textarea
                  id="answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  rows={10}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  placeholder={
                    answerLanguage === "zh"
                      ? "请结构化作答：先定义问题，再给方案与权衡。"
                      : "Answer with structure: define the problem, then give solution and trade-offs."
                  }
                />
              </div>

              <div className="flex items-center gap-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? uiLang === "zh"
                      ? "提交中..."
                      : "Submitting..."
                    : uiLang === "zh"
                      ? "提交并评估"
                      : "Submit for feedback"}
                </Button>
                {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
              </div>
            </CardContent>
          </Card>
        </form>

        <aside className="space-y-4">
          {feedback ? (
            <FeedbackPanel
              feedback={feedback}
              uiLang={uiLang}
              onAddToReview={handleAddToReview}
              onNextQuestion={handleNextQuestion}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>{uiLang === "zh" ? "反馈面板" : "Feedback panel"}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {uiLang === "zh"
                  ? "提交答案后，这里会显示 AI 评分、优缺点和下一步建议。"
                  : "After submission, AI score, strengths, weaknesses, and next step suggestions will appear here."}
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  )
}
