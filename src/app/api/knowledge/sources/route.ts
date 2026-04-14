import { NextResponse } from "next/server"

import { db } from "@/db/index"
import { knowledgeSources } from "@/db/schema"

type CreateSourceBody = {
  sourceType?: "file" | "github_url" | "plaintext"
  title?: string
  language?: "zh" | "en"
  roleTrackId?: string | null
  fileUrl?: string | null
  content?: string | null
}

export async function POST(request: Request) {
  let body: CreateSourceBody
  try {
    body = (await request.json()) as CreateSourceBody
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 })
  }

  const sourceType = body.sourceType
  const language = body.language
  const title = body.title?.trim()

  if (!sourceType || !["file", "github_url", "plaintext"].includes(sourceType)) {
    return NextResponse.json(
      { error: "sourceType must be file | github_url | plaintext." },
      { status: 400 },
    )
  }
  if (!language || !["zh", "en"].includes(language)) {
    return NextResponse.json({ error: "language must be zh | en." }, { status: 400 })
  }
  if (!title) {
    return NextResponse.json({ error: "title is required." }, { status: 400 })
  }

  let fileUrl: string | null = body.fileUrl?.trim() ?? null

  if (sourceType === "plaintext") {
    const content = body.content?.trim()
    if (!content) {
      return NextResponse.json(
        { error: "content is required for plaintext source." },
        { status: 400 },
      )
    }
    // Temporary storage strategy: embed plaintext as inline payload.
    fileUrl = `inline://${Buffer.from(content, "utf-8").toString("base64")}`
  }

  if ((sourceType === "file" || sourceType === "github_url") && !fileUrl) {
    return NextResponse.json(
      { error: "fileUrl is required for file/github_url source." },
      { status: 400 },
    )
  }

  const [created] = await db
    .insert(knowledgeSources)
    .values({
      sourceType,
      title,
      language,
      roleTrackId: body.roleTrackId ?? null,
      fileUrl,
      status: "pending",
    })
    .returning({ sourceId: knowledgeSources.id })

  if (!created) {
    return NextResponse.json({ error: "Failed to create source." }, { status: 500 })
  }

  return NextResponse.json({ sourceId: created.sourceId }, { status: 201 })
}

