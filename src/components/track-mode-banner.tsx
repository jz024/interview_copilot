"use client"

import Link from "next/link"

import { Button } from "@/components/ui/button"
import { useTrack, type InterviewTrack } from "@/lib/track-context"

const TRACK_LABEL: Record<
  InterviewTrack,
  { zh: string; en: string }
> = {
  cn: {
    zh: "🇨🇳 中文岗",
    en: "🇨🇳 China-market role",
  },
  en: {
    zh: "🇺🇸 英文岗",
    en: "🇺🇸 English-market role",
  },
  both: {
    zh: "📚 两个都准备",
    en: "📚 Both markets",
  },
}

export function TrackModeBanner() {
  const { track, uiLang, setUILang } = useTrack()
  const label = TRACK_LABEL[track][uiLang]

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">
          {uiLang === "zh" ? "当前模式：" : "Current mode:"}
        </span>
        <span className="font-medium">{label}</span>
        <Button variant="outline" size="sm" asChild>
          <Link href="/onboarding">
            {uiLang === "zh" ? "切换" : "Switch"}
          </Link>
        </Button>
      </div>
      <div className="flex items-center gap-2 border-t pt-3 sm:border-t-0 sm:pt-0">
        <span className="text-muted-foreground">
          {uiLang === "zh" ? "界面语言" : "UI language"}
        </span>
        <div className="flex rounded-lg border bg-background p-0.5">
          <Button
            type="button"
            variant={uiLang === "zh" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => setUILang("zh")}
          >
            中文
          </Button>
          <Button
            type="button"
            variant={uiLang === "en" ? "secondary" : "ghost"}
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => setUILang("en")}
          >
            English
          </Button>
        </div>
      </div>
    </div>
  )
}
