import { NextResponse } from "next/server"

import { pgRetrievalService } from "@/lib/retrieval"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get("q")?.trim()
  const lang = searchParams.get("lang")?.trim()
  const topic = searchParams.get("topic")?.trim()
  const category = searchParams.get("category")?.trim()
  const roleTrack = searchParams.get("roleTrack")?.trim()
  const topKRaw = Number(searchParams.get("topK") ?? "5")
  const topK = Number.isFinite(topKRaw)
    ? Math.max(1, Math.min(20, Math.floor(topKRaw)))
    : 5

  if (!q) {
    return NextResponse.json({ error: "q is required." }, { status: 400 })
  }

  if (lang && lang !== "zh" && lang !== "en") {
    return NextResponse.json({ error: "lang must be zh | en." }, { status: 400 })
  }

  const results = await pgRetrievalService.search(
    q,
    {
      language: (lang as "zh" | "en" | undefined) ?? undefined,
      topic: topic || undefined,
      category: category || undefined,
      roleTrack: roleTrack || undefined,
    },
    topK,
  )

  return NextResponse.json({
    query: q,
    topK,
    results,
  })
}

