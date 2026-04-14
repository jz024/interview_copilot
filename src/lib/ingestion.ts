import { createHash } from "node:crypto"

import { eq } from "drizzle-orm"

import { db } from "@/db/index"
import { knowledgeSources } from "@/db/schema"
import { chunkText } from "@/lib/chunking"
import { extractText } from "@/lib/extractors"
import { pgRetrievalService } from "@/lib/retrieval"

type SourceRow = {
  id: string
  sourceType: string | null
  title: string | null
  language: string | null
  roleTrackId: string | null
  fileUrl: string | null
  status: string | null
}

function inferLanguage(row: SourceRow): "zh" | "en" {
  return row.language === "zh" ? "zh" : "en"
}

function inferTopic(row: SourceRow): string {
  const title = row.title?.trim()
  return title && title.length > 0 ? title : "general"
}

function isGithubUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return (
      parsed.hostname === "github.com" ||
      parsed.hostname === "raw.githubusercontent.com"
    )
  } catch {
    return false
  }
}

function deterministicChunkId(sourceId: string, index: number): string {
  const hex = createHash("sha1").update(`${sourceId}:${index}`).digest("hex")
  const raw = hex.slice(0, 32)
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(
    12,
    16,
  )}-${raw.slice(16, 20)}-${raw.slice(20, 32)}`
}

async function fetchBufferFromUrl(url: string): Promise<Buffer> {
  if (url.startsWith("inline://")) {
    const encoded = url.slice("inline://".length)
    if (!encoded) throw new Error("Inline source payload is empty.")
    return Buffer.from(encoded, "base64")
  }

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to download source file: ${response.status}`)
  }
  const arrayBuffer = await response.arrayBuffer()
  return Buffer.from(arrayBuffer)
}

function mimeTypeFromUrl(url: string): string {
  if (url.startsWith("inline://")) return "text/plain"
  const lower = url.toLowerCase()
  if (lower.endsWith(".pdf")) return "application/pdf"
  if (lower.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  }
  if (lower.endsWith(".pptx")) {
    return "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  }
  if (lower.endsWith(".md")) return "text/markdown"
  if (lower.endsWith(".txt")) return "text/plain"
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html"
  return "text/plain"
}

export async function ingestSource(sourceId: string): Promise<void> {
  const [source] = await db
    .select()
    .from(knowledgeSources)
    .where(eq(knowledgeSources.id, sourceId))
    .limit(1)

  if (!source) {
    throw new Error(`Knowledge source not found: ${sourceId}`)
  }

  await db
    .update(knowledgeSources)
    .set({ status: "indexing" })
    .where(eq(knowledgeSources.id, sourceId))

  try {
    let extractedText = ""
    if (source.fileUrl && isGithubUrl(source.fileUrl)) {
      extractedText = await extractText({
        type: "github_url",
        url: source.fileUrl,
      })
    } else if (source.fileUrl) {
      const buffer = await fetchBufferFromUrl(source.fileUrl)
      extractedText = await extractText({
        type: "file",
        mimeType: mimeTypeFromUrl(source.fileUrl),
        buffer,
      })
    } else {
      throw new Error(
        "This source has no fileUrl. Plaintext ingestion requires a content column in knowledge_sources.",
      )
    }

    const language = inferLanguage(source)
    const topic = inferTopic(source)
    const chunks = chunkText(extractedText, { language })

    await pgRetrievalService.deleteBySource(sourceId)

    await pgRetrievalService.upsert(
      chunks.map((chunk, index) => ({
        id: deterministicChunkId(sourceId, index),
        sourceId,
        chunkText: chunk,
        topic,
        language,
        categoryHint: undefined,
        metadata: {
          sourceId,
          language,
          topic,
          sourceType: source.sourceType,
          roleTrack: source.roleTrackId,
          chunkIndex: index,
        },
      })),
    )

    await db
      .update(knowledgeSources)
      .set({ status: "indexed" })
      .where(eq(knowledgeSources.id, sourceId))
  } catch (error) {
    console.error("ingestSource failed", error)
    await db
      .update(knowledgeSources)
      .set({ status: "failed" })
      .where(eq(knowledgeSources.id, sourceId))
    throw error
  }
}

