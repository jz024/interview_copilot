import { desc } from "drizzle-orm"
import { NextResponse } from "next/server"

import { db } from "@/db/index"
import { mockSessions } from "@/db/schema"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const limitRaw = searchParams.get("limit")
  const limit = Math.max(1, Math.min(10, Number(limitRaw ?? "3") || 3))

  const rows = await db
    .select({
      id: mockSessions.id,
      sessionType: mockSessions.sessionType,
      category: mockSessions.category,
      languageMode: mockSessions.languageMode,
      status: mockSessions.status,
      finalScore: mockSessions.finalScore,
      createdAt: mockSessions.createdAt,
    })
    .from(mockSessions)
    .orderBy(desc(mockSessions.createdAt))
    .limit(limit)

  return NextResponse.json({ sessions: rows })
}

