import { eq, sql } from "drizzle-orm"

import { db } from "@/db/index"
import { knowledgeChunks } from "@/db/schema"
import { getEmbedding } from "@/lib/bedrock"

export interface ChunkResult {
  id: string
  chunkText: string
  topic: string
  language: string
  score: number
}

export interface SearchFilter {
  language?: "zh" | "en"
  topic?: string
  roleTrack?: string
  category?: string
}

export interface RetrievalService {
  search(
    query: string,
    filter: SearchFilter,
    topK?: number,
  ): Promise<ChunkResult[]>
  upsert(
    chunks: Array<{
      id: string
      sourceId: string
      chunkText: string
      topic: string
      language: string
      categoryHint?: string
      metadata?: Record<string, unknown>
    }>,
  ): Promise<void>
  deleteBySource(sourceId: string): Promise<void>
}

// V1: pgvector-backed implementation; swap for Pinecone without changing the interface
export const pgRetrievalService: RetrievalService = {
  async search(query, filter, topK = 5) {
    const queryEmbedding = await getEmbedding(query)
    const vectorLiteral = JSON.stringify(queryEmbedding)

    const conditions = [
      filter.language
        ? sql`${knowledgeChunks.language} = ${filter.language}`
        : undefined,
      filter.topic ? sql`${knowledgeChunks.topic} = ${filter.topic}` : undefined,
      filter.category
        ? sql`${knowledgeChunks.categoryHint} = ${filter.category}`
        : undefined,
      filter.roleTrack
        ? sql`${knowledgeChunks.metadata}->>'roleTrack' = ${filter.roleTrack}`
        : undefined,
    ].filter((c): c is Exclude<typeof c, undefined> => Boolean(c))

    const whereClause =
      conditions.length > 0
        ? sql`WHERE ${sql.join(conditions, sql` AND `)}`
        : sql``

    const queryResult = await db.execute<{
      id: string
      chunk_text: string | null
      topic: string | null
      language: string | null
      score: number | null
    }>(sql`
      SELECT
        id,
        chunk_text,
        topic,
        language,
        1 - (embedding <=> ${vectorLiteral}::vector) AS score
      FROM knowledge_chunks
      ${whereClause}
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT ${topK}
    `)

    return queryResult.rows.map((row) => ({
      id: row.id,
      chunkText: row.chunk_text ?? "",
      topic: row.topic ?? "",
      language: row.language ?? "",
      score: Number(row.score ?? 0),
    }))
  },
  async upsert(chunks) {
    for (const chunk of chunks) {
      const embedding = await getEmbedding(chunk.chunkText)
      const embeddingLiteral = JSON.stringify(embedding)
      const metadataValue = chunk.metadata ? JSON.stringify(chunk.metadata) : null

      await db.execute(sql`
        INSERT INTO knowledge_chunks (
          id,
          source_id,
          chunk_text,
          language,
          topic,
          category_hint,
          metadata,
          embedding
        )
        VALUES (
          ${chunk.id},
          ${chunk.sourceId},
          ${chunk.chunkText},
          ${chunk.language},
          ${chunk.topic},
          ${chunk.categoryHint ?? null},
          ${metadataValue}::jsonb,
          ${embeddingLiteral}::vector
        )
        ON CONFLICT (id)
        DO UPDATE SET
          source_id = EXCLUDED.source_id,
          chunk_text = EXCLUDED.chunk_text,
          language = EXCLUDED.language,
          topic = EXCLUDED.topic,
          category_hint = EXCLUDED.category_hint,
          metadata = EXCLUDED.metadata,
          embedding = EXCLUDED.embedding
      `)

      // Rate-limit protection for Bedrock calls.
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  },
  async deleteBySource(sourceId) {
    await db
      .delete(knowledgeChunks)
      .where(eq(knowledgeChunks.sourceId, sourceId))
  },
}
