import { eq } from "drizzle-orm"
import { NextResponse } from "next/server"

import { db } from "@/db/index"
import { mockMessages, mockSessions } from "@/db/schema"
import type { MockSummary } from "@/components/mock-summary-card"

type RouteContext = {
  params: Promise<{ sessionId: string }>
}

function buildMockSummary(languageMode: string | null): MockSummary {
  if (languageMode === "en") {
    return {
      overallScore: 7.5,
      highlights: ["Clear structure", "Good ownership and trade-off awareness"],
      improvements: ["Add more measurable impact", "Go deeper on edge cases"],
    }
  }

  return {
    overallScore: 7.5,
    highlights: ["回答有条理", "举例比较具体"],
    improvements: ["缺少数据支撑", "技术深度还可以更强"],
  }
}

export async function POST(_request: Request, context: RouteContext) {
  const { sessionId } = await context.params

  const [session] = await db
    .select()
    .from(mockSessions)
    .where(eq(mockSessions.id, sessionId))
    .limit(1)

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 })
  }

  // Ensure messages exist (useful for later real summarization).
  await db
    .select({ id: mockMessages.id })
    .from(mockMessages)
    .where(eq(mockMessages.sessionId, sessionId))
    .limit(1)

  const summary = buildMockSummary(session.languageMode)

  // Persist minimal fields for dashboard listing (full report arrives later).
  await db
    .update(mockSessions)
    .set({
      finalScore: summary.overallScore,
      finalFeedback:
        session.languageMode === "en"
          ? "Mock summary generated."
          : "已生成模拟面试总评摘要。",
    })
    .where(eq(mockSessions.id, sessionId))

  return NextResponse.json(summary)
}
