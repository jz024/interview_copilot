import { asc, eq } from "drizzle-orm"
import { NextResponse } from "next/server"

import { db } from "@/db/index"
import { mockMessages, mockSessions } from "@/db/schema"

type RouteContext = {
  params: Promise<{ sessionId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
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
    .orderBy(asc(mockMessages.createdAt))

  return NextResponse.json({ session, messages })
}
