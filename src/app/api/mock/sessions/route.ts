import { NextResponse } from "next/server"

import { db } from "@/db/index"
import { mockMessages, mockSessions } from "@/db/schema"
import {
  getMockInterviewOpeningMessage,
  isValidMockSessionType,
  type MockInterviewMarket,
} from "@/lib/prompts"

type CreateBody = {
  sessionType?: string
  track?: MockInterviewMarket
  languageMode?: "zh" | "en"
}

export async function POST(request: Request) {
  let body: CreateBody
  try {
    body = (await request.json()) as CreateBody
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const { sessionType, track, languageMode } = body
  if (!sessionType || !track || !languageMode) {
    return NextResponse.json(
      { error: "sessionType, track, and languageMode are required" },
      { status: 400 },
    )
  }

  if (track !== "cn" && track !== "en") {
    return NextResponse.json({ error: "track must be cn or en" }, { status: 400 })
  }

  if (languageMode !== "zh" && languageMode !== "en") {
    return NextResponse.json(
      { error: "languageMode must be zh or en" },
      { status: 400 },
    )
  }

  if (!isValidMockSessionType(sessionType, track)) {
    return NextResponse.json(
      { error: "sessionType does not match track" },
      { status: 400 },
    )
  }

  const openingMessage = getMockInterviewOpeningMessage(
    sessionType,
    track,
    languageMode,
  )

  try {
    const [session] = await db
      .insert(mockSessions)
      .values({
        sessionType,
        languageMode,
        category: track,
        status: "active",
      })
      .returning({ id: mockSessions.id })

    if (!session) {
      return NextResponse.json(
        { error: "Failed to create session" },
        { status: 500 },
      )
    }

    await db.insert(mockMessages).values({
      sessionId: session.id,
      role: "interviewer",
      content: openingMessage,
    })

    return NextResponse.json({
      sessionId: session.id,
      openingMessage,
    })
  } catch (err) {
    console.error(err)
    return NextResponse.json(
      { error: "Database error while creating session" },
      { status: 500 },
    )
  }
}
