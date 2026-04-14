import { eq } from "drizzle-orm"
import { NextResponse } from "next/server"

import { db } from "@/db/index"
import { mockMessages, mockSessions, reviewQueue } from "@/db/schema"

export type MockReport = {
  overallScore: number
  dimensionScores: Record<string, number>
  highlights: string[]
  improvements: string[]
  perAnswerNotes: Array<{
    userMessageId: string
    score: number
    note: string
  }>
  suggestedNextStep: string
  weakTopics: string[]
}

type RouteContext = {
  params: Promise<{ sessionId: string }>
}

function buildMockReport(languageMode: string | null): MockReport {
  if (languageMode === "en") {
    return {
      overallScore: 7.4,
      dimensionScores: {
        structure: 7.5,
        depth: 7.0,
        communication: 7.8,
        correctness: 7.3,
      },
      highlights: ["Clear structure", "Good communication and calm pacing"],
      improvements: ["Add measurable impact", "Go deeper on edge cases"],
      perAnswerNotes: [],
      suggestedNextStep: "Do one resume deep dive round and practice quantifying impact.",
      weakTopics: ["Behavioral-Impact", "Edge Cases"],
    }
  }

  return {
    overallScore: 7.4,
    dimensionScores: {
      结构: 7.5,
      深度: 7.0,
      表达: 7.8,
      正确性: 7.3,
    },
    highlights: ["回答结构清晰", "表达稳定，能给出例子"],
    improvements: ["量化结果不足", "边界情况与 trade-off 深度不够"],
    perAnswerNotes: [],
    suggestedNextStep: "建议再做一轮简历 deep dive，并刻意练习量化与边界情况展开。",
    weakTopics: ["量化表达", "边界情况"],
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

  const messages = await db
    .select()
    .from(mockMessages)
    .where(eq(mockMessages.sessionId, sessionId))

  const userMessages = messages.filter((m) => m.role === "user" && m.content)

  const report = buildMockReport(session.languageMode)
  report.perAnswerNotes = userMessages.map((m, idx) => ({
    userMessageId: m.id,
    score: Math.max(5.5, 8.2 - idx * 0.4),
    note:
      session.languageMode === "en"
        ? "Good direction. Add one concrete metric and mention one failure mode or edge case."
        : "方向不错。建议补充一个可量化指标，并提到一个失败模式或边界情况。",
  }))

  // Write weak topics into review_queue (mock user: userId null).
  // De-dupe by (reason, status, dueAt, questionId) is not enforceable here; keep it simple.
  const now = new Date()
  const dueAt = new Date(now.getTime() + 24 * 60 * 60 * 1000)

  const insertRows = report.weakTopics.map(() => ({
    userId: null,
    questionId: null,
    dueAt,
    priority: 2,
    reason: "weak_topic",
    status: "pending",
  }))

  if (insertRows.length > 0) {
    await db.insert(reviewQueue).values(insertRows)
  }

  // Persist minimal summary onto the session for dashboard listing.
  await db
    .update(mockSessions)
    .set({
      finalScore: report.overallScore,
      finalFeedback:
        session.languageMode === "en"
          ? "Mock report generated."
          : "已生成模拟面试报告。",
    })
    .where(eq(mockSessions.id, sessionId))

  return NextResponse.json(report)
}

