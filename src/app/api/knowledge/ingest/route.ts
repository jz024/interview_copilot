import { NextResponse } from "next/server"

import { ingestSource } from "@/lib/ingestion"

type IngestBody = {
  sourceId?: string
}

export async function POST(request: Request) {
  let body: IngestBody
  try {
    body = (await request.json()) as IngestBody
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 })
  }

  const sourceId = body.sourceId?.trim()
  if (!sourceId) {
    return NextResponse.json({ error: "sourceId is required." }, { status: 400 })
  }

  // Fire-and-forget for async indexing.
  void ingestSource(sourceId).catch((error) => {
    console.error("Background ingest failed", { sourceId, error })
  })

  return NextResponse.json(
    {
      accepted: true,
      sourceId,
      message: "Ingestion started in background.",
    },
    { status: 202 },
  )
}

