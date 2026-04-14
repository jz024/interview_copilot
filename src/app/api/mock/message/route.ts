import { eq } from "drizzle-orm"
import { NextResponse } from "next/server"

import { db } from "@/db/index"
import { mockMessages, mockSessions } from "@/db/schema"
import { pgRetrievalService } from "@/lib/retrieval"

type MessageBody = {
  sessionId?: string
  userMessage?: string
}

type StreamPayload = {
  role: "interviewer"
  content: string
  isFinished: boolean
}

function buildInterviewerReply(
  sessionType: string | null,
  languageMode: string | null,
  userMessage: string,
  turnCount: number,
): { content: string; isFinished: boolean } {
  const trimmed = userMessage.trim()
  const finished = turnCount >= 3 || /thank|结束|没了|that's all/i.test(trimmed)

  if (languageMode === "zh") {
    if (finished) {
      return {
        content:
          "好的，今天的模拟面试就到这里。整体上你的表达比较清晰，但还可以再补充更多细节和量化结果。感谢你的时间。\n[INTERVIEW_ENDED]",
        isFinished: true,
      }
    }

    const followUpByType: Record<string, string> = {
      technical_coding:
        "明白了。我想继续追问一个技术细节：如果线上负载继续增大，你会优先优化哪一层？为什么？",
      resume_deepdive:
        "谢谢。继续围绕这个项目追问一下：当时最难的权衡是什么？你最终为什么选择那种方案？",
      hr_behavioral:
        "收到。能不能再举一个更具体的例子，说明你当时是如何处理分歧或压力的？",
      technical_resume:
        "好的。结合你刚才的经历，再展开讲一下一个关键技术决策，以及它带来的 trade-off。",
      coding:
        "好的。请继续说明你的解法复杂度、边界情况，以及如果数据规模扩大你会如何优化。",
      behavioral:
        "谢谢。请用更完整的 STAR 结构补充一下其中的 Action 和 Result 部分。",
    }

    return {
      content:
        followUpByType[sessionType ?? ""] ??
        "谢谢你的回答。能否进一步补充你的思考过程、关键取舍，以及最终结果？",
      isFinished: false,
    }
  }

  if (finished) {
    return {
      content:
        "Thanks — that wraps up this mock interview. Your answers were structured, but you could add more concrete detail and sharper trade-off analysis. Thank you for your time.\n[INTERVIEW_ENDED]",
      isFinished: true,
    }
  }

  const followUpByType: Record<string, string> = {
    technical_coding:
      "Got it. Let's go one level deeper: if traffic doubled again in production, which layer would you optimize first, and why?",
    resume_deepdive:
      "Thanks. Staying on that project, what was the hardest trade-off you had to make, and why did you choose that direction?",
    hr_behavioral:
      "Understood. Can you give a more specific example of how you handled disagreement or pressure in that situation?",
    technical_resume:
      "Good. Based on that project, walk me through one technical decision you owned and the trade-offs behind it.",
    coding:
      "Makes sense. Now explain the complexity, edge cases, and how your approach would change at larger scale.",
    behavioral:
      "Thanks. Please tighten that into a clearer STAR answer, especially the Action and Result parts.",
  }

  return {
    content:
      followUpByType[sessionType ?? ""] ??
      "Thanks. Can you expand on your reasoning, trade-offs, and the final outcome?",
    isFinished: false,
  }
}

function injectRetrievalHint(
  reply: { content: string; isFinished: boolean },
  languageMode: string | null,
  retrievalContext: string,
): { content: string; isFinished: boolean } {
  if (!retrievalContext.trim()) return reply

  const short = retrievalContext.slice(0, 260)
  const hint =
    languageMode === "zh"
      ? `\n\n参考追问线索：${short}`
      : `\n\nReference hint for follow-up: ${short}`

  return {
    ...reply,
    content: reply.content + hint,
  }
}

function sseChunk(payload: StreamPayload): string {
  return `data: ${JSON.stringify(payload)}\n\n`
}

export async function POST(request: Request) {
  let body: MessageBody
  try {
    body = (await request.json()) as MessageBody
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const sessionId = body.sessionId?.trim()
  const userMessage = body.userMessage?.trim()

  if (!sessionId || !userMessage) {
    return NextResponse.json(
      { error: "sessionId and userMessage are required" },
      { status: 400 },
    )
  }

  const [session] = await db
    .select()
    .from(mockSessions)
    .where(eq(mockSessions.id, sessionId))
    .limit(1)

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 })
  }

  await db.insert(mockMessages).values({
    sessionId,
    role: "user",
    content: userMessage,
  })

  const existingMessages = await db
    .select()
    .from(mockMessages)
    .where(eq(mockMessages.sessionId, sessionId))

  const userTurnCount = existingMessages.filter((msg) => msg.role === "user").length

  let retrievalContext = ""
  try {
    const relevantChunks = await pgRetrievalService.search(
      userMessage,
      {
        language:
          session.languageMode === "zh" || session.languageMode === "en"
            ? session.languageMode
            : undefined,
      },
      2,
    )
    retrievalContext = relevantChunks.map((chunk) => chunk.chunkText).join("\n\n")
  } catch (error) {
    console.error("Mock message retrieval failed", error)
  }

  const baseReply = buildInterviewerReply(
    session.sessionType,
    session.languageMode,
    userMessage,
    userTurnCount,
  )
  const reply = injectRetrievalHint(baseReply, session.languageMode, retrievalContext)

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder()
      const chunkSize = 24

      for (let i = 0; i < reply.content.length; i += chunkSize) {
        const partial = reply.content.slice(0, i + chunkSize)
        controller.enqueue(
          encoder.encode(
            sseChunk({
              role: "interviewer",
              content: partial,
              isFinished: false,
            }),
          ),
        )
        await new Promise((resolve) => setTimeout(resolve, 25))
      }

      await db.insert(mockMessages).values({
        sessionId,
        role: "interviewer",
        content: reply.content,
      })

      if (reply.isFinished) {
        await db
          .update(mockSessions)
          .set({
            status: "completed",
            finalFeedback:
              session.languageMode === "zh"
                ? "Mock interview completed."
                : "Mock interview completed.",
          })
          .where(eq(mockSessions.id, sessionId))
      }

      controller.enqueue(
        encoder.encode(
          sseChunk({
            role: "interviewer",
            content: reply.content,
            isFinished: reply.isFinished,
          }),
        ),
      )
      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
