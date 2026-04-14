import { eq } from "drizzle-orm"
import { NextResponse } from "next/server"

import type { EvaluateResponse } from "@/components/feedback-panel"
import { db } from "@/db/index"
import { questions } from "@/db/schema"
import { buildEvaluationPrompt } from "@/lib/prompts"
import { pgRetrievalService } from "@/lib/retrieval"

type EvaluateRequest = {
  questionId?: string
  answer?: string
  answerLanguage?: "zh" | "en"
}

const MOCK_ZH: EvaluateResponse = {
  totalScore: 7.5,
  rubricScores: {
    accuracy: 8,
    completeness: 7,
    clarity: 7.5,
  },
  strengths: ["覆盖了核心概念", "举例清晰"],
  weaknesses: ["缺少时间复杂度分析", "没有提到边界情况"],
  suggestedNextStep: "建议练习相关的系统设计题",
  betterAnswer:
    "一个更完整的回答应先定义问题边界，再给出主方案与复杂度分析，最后补充 trade-offs 与边界情况。",
}

const MOCK_EN: EvaluateResponse = {
  totalScore: 7.5,
  rubricScores: {
    accuracy: 8,
    completeness: 7,
    clarity: 7.5,
  },
  strengths: ["You covered the core concepts", "Examples were easy to follow"],
  weaknesses: ["Missing time-complexity analysis", "Edge cases were not discussed"],
  suggestedNextStep: "Practice a related system-design prompt next",
  betterAnswer:
    "A stronger answer should define scope first, present the primary approach with complexity, then include trade-offs and edge cases.",
}

export async function POST(request: Request) {
  let body: EvaluateRequest | null = null
  try {
    body = (await request.json()) as EvaluateRequest
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 },
    )
  }

  if (!body?.questionId || !body.answer?.trim()) {
    return NextResponse.json(
      { error: "questionId and answer are required" },
      { status: 400 },
    )
  }

  const [question] = await db
    .select({
      id: questions.id,
      topic: questions.topic,
      category: questions.category,
      promptZh: questions.promptZh,
      promptEn: questions.promptEn,
      rubric: questions.rubric,
    })
    .from(questions)
    .where(eq(questions.id, body.questionId))
    .limit(1)

  let retrievalContext = ""
  if (question) {
    try {
      const relevantChunks = await pgRetrievalService.search(
        question.topic,
        {
          language: body.answerLanguage,
          category: question.category ?? undefined,
        },
        3,
      )
      retrievalContext = relevantChunks.map((chunk) => chunk.chunkText).join("\n\n")

      // Build evaluation prompt now to keep retrieval→prompt pipeline in place.
      void buildEvaluationPrompt({
        question: {
          topic: question.topic ?? "general",
          category: question.category ?? "technical",
          promptZh: question.promptZh,
          promptEn: question.promptEn,
          rubric: question.rubric,
        },
        attempt: {
          answer: body.answer,
          languageUsed: body.answerLanguage ?? "zh",
        },
        retrievalContext,
      })
    } catch (error) {
      console.error("Evaluate retrieval context failed", error)
    }
  }

  const response = body.answerLanguage === "en" ? { ...MOCK_EN } : { ...MOCK_ZH }
  if (retrievalContext) {
    response.suggestedNextStep =
      body.answerLanguage === "en"
        ? "Practice a follow-up question using retrieval-backed context from related notes."
        : "建议结合知识库检索到的参考内容，再练一轮同主题问题。"
  }

  return NextResponse.json(response)
}
