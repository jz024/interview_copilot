type ChunkingLanguage = "zh" | "en"

type ChunkingOptions = {
  chunkSize?: number
  overlap?: number
  language?: ChunkingLanguage
}

function splitSentences(text: string, language: ChunkingLanguage): string[] {
  const normalized = text.replace(/\s+/g, " ").trim()
  if (!normalized) return []

  const regex =
    language === "zh"
      ? /[^。！？!?]+[。！？!?]?/g
      : /[^.!?]+[.!?]?/g

  const matches = normalized.match(regex) ?? []
  return matches.map((s) => s.trim()).filter((s) => s.length > 0)
}

function splitByParagraph(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
}

function mergeWithOverlap(baseChunks: string[], overlap: number): string[] {
  const merged: string[] = []
  for (let i = 0; i < baseChunks.length; i += 1) {
    const current = baseChunks[i]
    if (!current) continue
    if (i === 0 || overlap <= 0) {
      merged.push(current)
      continue
    }

    const prev = baseChunks[i - 1] ?? ""
    const prefix = prev.slice(Math.max(0, prev.length - overlap))
    merged.push(`${prefix}\n${current}`.trim())
  }
  return merged
}

function splitLongParagraph(
  paragraph: string,
  chunkSize: number,
  language: ChunkingLanguage,
): string[] {
  if (paragraph.length <= chunkSize) {
    return [paragraph]
  }

  const sentences = splitSentences(paragraph, language)
  if (sentences.length === 0) {
    const chunks: string[] = []
    for (let i = 0; i < paragraph.length; i += chunkSize) {
      chunks.push(paragraph.slice(i, i + chunkSize))
    }
    return chunks
  }

  const chunks: string[] = []
  let current = ""

  for (const sentence of sentences) {
    if (!current) {
      current = sentence
      continue
    }

    const candidate = `${current} ${sentence}`
    if (candidate.length <= chunkSize) {
      current = candidate
      continue
    }

    chunks.push(current.trim())
    if (sentence.length > chunkSize) {
      for (let i = 0; i < sentence.length; i += chunkSize) {
        chunks.push(sentence.slice(i, i + chunkSize))
      }
      current = ""
    } else {
      current = sentence
    }
  }

  if (current.trim()) chunks.push(current.trim())
  return chunks
}

export function chunkText(text: string, options: ChunkingOptions = {}): string[] {
  const chunkSize = options.chunkSize ?? 500
  const overlap = options.overlap ?? 50
  const language = options.language ?? "en"

  if (!text.trim()) return []

  const paragraphs = splitByParagraph(text)
  const baseChunks = paragraphs.flatMap((paragraph) =>
    splitLongParagraph(paragraph, chunkSize, language),
  )

  const withOverlap = mergeWithOverlap(baseChunks, overlap)
  return withOverlap
    .map((c) => c.trim())
    .filter((c) => c.length >= 50)
}

