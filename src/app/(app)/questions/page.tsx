"use client"

import * as React from "react"

import { QuestionCard, type QuestionListItem } from "@/components/question-card"
import { Button } from "@/components/ui/button"
import { useTrack, type InterviewTrack } from "@/lib/track-context"

type Category = QuestionListItem["category"]
type DifficultyFilter = "all" | QuestionListItem["difficulty"]
type LanguageFilter = "all" | "zh" | "en" | "bilingual"
type TrackFilter = "auto" | InterviewTrack
type CategoryFilter = "all" | Category

const QUESTIONS: QuestionListItem[] = [
  {
    id: "b0000001-0000-4000-8000-000000000001",
    category: "technical",
    topic: "Redis",
    difficulty: "medium",
    targetMarket: "cn",
    promptZh: "请解释 Redis 的缓存击穿、雪崩和穿透，并给出应对策略。",
    promptEn: "Explain cache breakdown, avalanche, and penetration in Redis.",
    lastPracticedAt: "Today 10:20",
    masteryScore: 64,
  },
  {
    id: "b0000001-0000-4000-8000-000000000003",
    category: "technical",
    topic: "Concurrency",
    difficulty: "medium",
    targetMarket: "cn",
    promptZh: "解释死锁的必要条件以及工程中的规避策略。",
    promptEn: "Explain deadlock conditions and practical prevention strategies.",
    lastPracticedAt: "Yesterday",
    masteryScore: 57,
  },
  {
    id: "b0000001-0000-4000-8000-000000000004",
    category: "technical",
    topic: "APIs",
    difficulty: "easy",
    targetMarket: "en",
    promptZh: "REST 和 GraphQL 的主要差异是什么？",
    promptEn: "Compare REST and GraphQL in practical API design.",
    masteryScore: 72,
  },
  {
    id: "b0000001-0000-4000-8000-000000000005",
    category: "technical",
    topic: "Databases",
    difficulty: "medium",
    targetMarket: "en",
    promptEn: "Why are B-Tree indexes good for range queries?",
    promptZh: "为什么 B-Tree 索引适合范围查询？",
    lastPracticedAt: "Last Monday",
    masteryScore: 68,
  },
  {
    id: "b0000001-0000-4000-8000-000000000009",
    category: "behavioral",
    topic: "Behavioral-Leadership",
    difficulty: "medium",
    targetMarket: "both",
    promptEn:
      "Tell me about a time you disagreed with your manager and how you handled it.",
    promptZh: "讲一次你和上级意见不一致并最终推进落地的经历。",
    lastPracticedAt: "Today 09:05",
    masteryScore: 70,
  },
  {
    id: "b0000001-0000-4000-8000-00000000000a",
    category: "behavioral",
    topic: "Behavioral-Learning",
    difficulty: "easy",
    targetMarket: "both",
    promptEn:
      "Describe how you learned a new stack quickly and still shipped on time.",
    promptZh: "描述你如何快速学习新技术并按时交付。",
    masteryScore: 74,
  },
  {
    id: "b0000001-0000-4000-8000-00000000000b",
    category: "coding",
    topic: "Algorithms",
    difficulty: "easy",
    targetMarket: "both",
    promptEn: "Explain your Two Sum approach and complexity analysis.",
    promptZh: "解释 Two Sum 的解题思路和复杂度分析。",
    lastPracticedAt: "Yesterday",
    masteryScore: 80,
  },
  {
    id: "b0000001-0000-4000-8000-00000000000c",
    category: "coding",
    topic: "Complexity",
    difficulty: "easy",
    targetMarket: "both",
    promptEn: "Derive the complexity of nested loops with inner loop up to i.",
    promptZh: "推导内层循环到 i 的双重循环复杂度。",
    masteryScore: 76,
  },
  {
    id: "b0000001-0000-4000-8000-00000000000d",
    category: "behavioral",
    topic: "Resume Deep Dive",
    difficulty: "medium",
    targetMarket: "en",
    promptEn:
      "Walk me through a challenging project on your resume. What was the goal, your role, the biggest technical trade-off, and the outcome?",
    promptZh:
      "请结合简历上最有挑战的一个项目：目标、你的职责、关键技术权衡与结果。",
    masteryScore: 65,
  },
  {
    id: "b0000001-0000-4000-8000-00000000000e",
    category: "technical",
    topic: "Redis",
    difficulty: "medium",
    targetMarket: "en",
    promptEn:
      "You mentioned using Redis in your last role — how did you handle cache invalidation? What could go wrong?",
    promptZh:
      "你简历里提到用过 Redis——请说明当时如何做缓存失效？有哪些风险？",
    lastPracticedAt: "Last week",
    masteryScore: 58,
  },
]

function categoryLabel(category: Category, track: InterviewTrack, uiLang: "zh" | "en") {
  if (category === "technical") {
    if (track === "cn") return uiLang === "zh" ? "八股" : "Bagu"
    if (track === "en") return "Technical Concepts"
    return uiLang === "zh" ? "八股 / Technical Deep Dive" : "Bagu / Technical Deep Dive"
  }
  if (category === "behavioral") {
    return uiLang === "zh" ? "行为面试" : "Behavioral"
  }
  return "Coding"
}

function supportsLanguage(q: QuestionListItem): "zh" | "en" | "bilingual" {
  const hasZh = Boolean(q.promptZh)
  const hasEn = Boolean(q.promptEn)
  if (hasZh && hasEn) return "bilingual"
  if (hasZh) return "zh"
  return "en"
}

function topicOptions(questions: QuestionListItem[]): string[] {
  const deduped = Array.from(new Set(questions.map((q) => q.topic)))
  return deduped.sort((a, b) => a.localeCompare(b))
}

export default function QuestionsPage() {
  const { track, uiLang } = useTrack()
  const [trackFilter, setTrackFilter] = React.useState<TrackFilter>("auto")
  const [category, setCategory] = React.useState<CategoryFilter>("all")
  const [topic, setTopic] = React.useState<string>("all")
  const [difficulty, setDifficulty] = React.useState<DifficultyFilter>("all")
  const [language, setLanguage] = React.useState<LanguageFilter>("all")

  const effectiveTrack: InterviewTrack = trackFilter === "auto" ? track : trackFilter

  const trackScoped = React.useMemo(() => {
    if (effectiveTrack === "both") return QUESTIONS
    return QUESTIONS.filter(
      (q) => q.targetMarket === "both" || q.targetMarket === effectiveTrack,
    )
  }, [effectiveTrack])

  const filteredQuestions = React.useMemo(() => {
    return trackScoped.filter((q) => {
      const languageState = supportsLanguage(q)
      const categoryOk = category === "all" || q.category === category
      const topicOk = topic === "all" || q.topic === topic
      const difficultyOk = difficulty === "all" || q.difficulty === difficulty
      const languageOk = language === "all" || languageState === language
      return categoryOk && topicOk && difficultyOk && languageOk
    })
  }, [trackScoped, category, topic, difficulty, language])

  const topics = React.useMemo(() => topicOptions(trackScoped), [trackScoped])

  const categories: Array<{ value: Category; label: string }> = React.useMemo(
    () => [
      { value: "technical", label: categoryLabel("technical", effectiveTrack, uiLang) },
      { value: "behavioral", label: categoryLabel("behavioral", effectiveTrack, uiLang) },
      { value: "coding", label: categoryLabel("coding", effectiveTrack, uiLang) },
    ],
    [effectiveTrack, uiLang],
  )

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {uiLang === "zh" ? "题库" : "Question Bank"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {uiLang === "zh"
            ? "按 Interview Track、类别、Topic、难度与语言筛选题目。"
            : "Filter by interview track, category, topic, difficulty, and language."}
        </p>
      </header>

      <section className="space-y-4 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {uiLang === "zh" ? "Track：" : "Track:"}
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={trackFilter === "auto" ? "secondary" : "outline"}
              onClick={() => setTrackFilter("auto")}
            >
              {uiLang === "zh" ? `跟随当前模式 (${track.toUpperCase()})` : `Auto (${track.toUpperCase()})`}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={trackFilter === "cn" ? "secondary" : "outline"}
              onClick={() => setTrackFilter("cn")}
            >
              🇨🇳 CN
            </Button>
            <Button
              type="button"
              size="sm"
              variant={trackFilter === "en" ? "secondary" : "outline"}
              onClick={() => setTrackFilter("en")}
            >
              🇺🇸 EN
            </Button>
            <Button
              type="button"
              size="sm"
              variant={trackFilter === "both" ? "secondary" : "outline"}
              onClick={() => setTrackFilter("both")}
            >
              📚 BOTH
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">
              {uiLang === "zh" ? "类别" : "Category"}
            </span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryFilter)}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">{uiLang === "zh" ? "全部" : "All"}</option>
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">Topic</span>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">{uiLang === "zh" ? "全部" : "All"}</option>
              {topics.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">
              {uiLang === "zh" ? "难度" : "Difficulty"}
            </span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyFilter)}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">{uiLang === "zh" ? "全部" : "All"}</option>
              <option value="easy">easy</option>
              <option value="medium">medium</option>
              <option value="hard">hard</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs text-muted-foreground">
              {uiLang === "zh" ? "题目语言" : "Question language"}
            </span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageFilter)}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="all">{uiLang === "zh" ? "全部" : "All"}</option>
              <option value="zh">{uiLang === "zh" ? "有中文版" : "Has Chinese"}</option>
              <option value="en">{uiLang === "zh" ? "有英文版" : "Has English"}</option>
              <option value="bilingual">
                {uiLang === "zh" ? "中英双语" : "Bilingual"}
              </option>
            </select>
          </label>
        </div>
      </section>

      <section className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {uiLang === "zh" ? "共筛选出" : "Showing"}{" "}
          <span className="font-medium text-foreground">{filteredQuestions.length}</span>{" "}
          {uiLang === "zh" ? "道题" : "questions"}
        </p>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredQuestions.map((question) => (
            <QuestionCard
              key={question.id}
              question={question}
              uiLang={uiLang}
              categoryLabel={categoryLabel(question.category, effectiveTrack, uiLang)}
            />
          ))}
        </div>

        {filteredQuestions.length === 0 && (
          <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            {uiLang === "zh"
              ? "没有符合条件的题目，试试放宽过滤条件。"
              : "No question matches the current filters. Try widening filters."}
          </div>
        )}
      </section>
    </div>
  )
}
