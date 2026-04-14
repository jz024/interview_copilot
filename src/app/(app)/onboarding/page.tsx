"use client"

import { useRouter } from "next/navigation"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useTrack, type InterviewTrack } from "@/lib/track-context"

type Option = {
  id: InterviewTrack
  titleZh: string
  titleEn: string
  bodyZh: string
  bodyEn: string
  emoji: string
}

const OPTIONS: Option[] = [
  {
    id: "cn",
    emoji: "🇨🇳",
    titleZh: "中文岗",
    titleEn: "China-market role",
    bodyZh:
      "面向国内与中文环境：包含八股、中文简历 deep dive；behavioral 占比相对较小。",
    bodyEn:
      "Domestic / Chinese-speaking interviews: 八股-style theory, resume deep dive in Chinese; lighter behavioral share.",
  },
  {
    id: "en",
    emoji: "🇺🇸",
    titleZh: "英文岗",
    titleEn: "English-market role",
    bodyZh:
      "面向北美与英文环境：无独立八股模块，技术概念融入简历 deep dive；behavioral 占比更大。",
    bodyEn:
      "US / English-speaking interviews: no separate 八股 track; concepts in resume deep dive; heavier behavioral focus.",
  },
  {
    id: "both",
    emoji: "📚",
    titleZh: "两个都要准备",
    titleEn: "Prepare for both",
    bodyZh: "同时覆盖中文岗与英文岗常见路径，题目与练习会按你的设置过滤。",
    bodyEn:
      "Cover both pipelines; question banks and drills follow your track filters.",
  },
]

export default function OnboardingPage() {
  const router = useRouter()
  const { setTrack, uiLang } = useTrack()

  function choose(next: InterviewTrack) {
    setTrack(next)
    router.push("/dashboard")
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-6 py-10">
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {uiLang === "zh" ? "选择面试市场" : "Choose interview market"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {uiLang === "zh"
            ? "这与界面语言无关；你仍可用中文界面准备英文岗。"
            : "Independent of UI language — you can use Chinese UI while prepping for English-market roles."}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => choose(opt.id)}
            className="text-left transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Card className="h-full border-border transition hover:border-primary/60 hover:shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <span aria-hidden>{opt.emoji}</span>
                  {uiLang === "zh" ? opt.titleZh : opt.titleEn}
                </CardTitle>
                <CardDescription className="text-pretty">
                  {uiLang === "zh" ? opt.bodyZh : opt.bodyEn}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <span className="text-sm font-medium text-primary">
                  {uiLang === "zh" ? "选择并进入 Dashboard →" : "Continue to Dashboard →"}
                </span>
              </CardContent>
            </Card>
          </button>
        ))}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        {uiLang === "zh"
          ? "偏好保存在本机浏览器（Phase 2 mock user）；接入登录后会同步到账户。"
          : "Saved in this browser for the mock user; will sync to your account with auth."}
      </p>
    </div>
  )
}
