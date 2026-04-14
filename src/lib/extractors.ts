import path from "node:path"

import * as cheerio from "cheerio"
import mammoth from "mammoth"
import { parseOffice } from "officeparser"
import { PDFParse } from "pdf-parse"

export const SUPPORTED_FORMATS = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "pptx",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/html": "html",
} as const

export const SUPPORTED_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".pptx",
  ".txt",
  ".md",
  ".html",
] as const

type SourceInput = {
  type: "file" | "github_url" | "plaintext"
  mimeType?: string
  buffer?: Buffer
  url?: string
  content?: string
}

function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function stripRepeatedBoilerplate(raw: string): string {
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  const counts = new Map<string, number>()
  for (const line of lines) {
    counts.set(line, (counts.get(line) ?? 0) + 1)
  }

  // Heuristic: remove short lines repeated many times (page numbers / headers / footers).
  const filtered = lines.filter((line) => {
    const count = counts.get(line) ?? 0
    if (line.length <= 40 && count >= 4) return false
    if (/^page\s*\d+$/i.test(line)) return false
    if (/^\d+\s*\/\s*\d+$/.test(line)) return false
    return true
  })

  return normalizeWhitespace(filtered.join("\n"))
}

export async function extractPdf(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer })
  const parsed = await parser.getText()
  await parser.destroy()
  return stripRepeatedBoilerplate(parsed.text ?? "")
}

export async function extractDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.convertToHtml({ buffer })
  const $ = cheerio.load(result.value)
  const blocks: string[] = []

  $("h1, h2, h3, h4, h5, h6, p, li").each((_, node) => {
    const text = $(node).text().trim()
    if (text.length > 0) {
      blocks.push(text)
    }
  })

  if (blocks.length === 0) {
    return normalizeWhitespace(result.value)
  }
  return normalizeWhitespace(blocks.join("\n\n"))
}

export async function extractPptx(buffer: Buffer): Promise<string> {
  const ast = await parseOffice(buffer)
  // officeparser keeps slide order in AST content; toText() preserves readable sequence.
  return normalizeWhitespace(ast.toText())
}

export async function extractPlaintext(buffer: Buffer): Promise<string> {
  return normalizeWhitespace(buffer.toString("utf-8"))
}

export async function extractHtml(buffer: Buffer): Promise<string> {
  const html = buffer.toString("utf-8")
  const $ = cheerio.load(html)
  $("script, style, noscript").remove()
  const bodyText = $("body").text() || $.root().text()
  return normalizeWhitespace(bodyText)
}

function toRawGithubUrl(url: string): string {
  const parsed = new URL(url)
  if (parsed.hostname === "raw.githubusercontent.com") {
    return url
  }
  if (parsed.hostname !== "github.com") {
    throw new Error("Only github.com or raw.githubusercontent.com URLs are supported.")
  }

  // github.com/user/repo/blob/main/path/to/file.md -> raw.githubusercontent.com/user/repo/main/path/to/file.md
  const parts = parsed.pathname.split("/").filter(Boolean)
  if (parts.length < 5 || parts[2] !== "blob") {
    throw new Error("GitHub URL must point to a file under /blob/.")
  }
  const [owner, repo, , branch, ...restPath] = parts
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${restPath.join("/")}`
}

function extensionFromUrl(url: string): string {
  const parsed = new URL(url)
  return path.extname(parsed.pathname).toLowerCase()
}

async function extractFromRawByExtension(url: string, text: string): Promise<string> {
  const ext = extensionFromUrl(url)
  const buffer = Buffer.from(text, "utf-8")

  if (ext === ".md" || ext === ".txt") return extractPlaintext(buffer)
  if (ext === ".html" || ext === ".htm") return extractHtml(buffer)

  // For binary office files over URL, fallback is plain text as last resort.
  return normalizeWhitespace(text)
}

export async function extractGithubUrl(url: string): Promise<string> {
  const rawUrl = toRawGithubUrl(url)
  const response = await fetch(rawUrl)
  if (!response.ok) {
    throw new Error(`Failed to fetch GitHub raw content: ${response.status}`)
  }
  const content = await response.text()
  return extractFromRawByExtension(rawUrl, content)
}

export async function extractText(source: SourceInput): Promise<string> {
  if (source.type === "plaintext") {
    if (!source.content?.trim()) {
      throw new Error("Plaintext source requires non-empty content.")
    }
    return normalizeWhitespace(source.content)
  }

  if (source.type === "github_url") {
    if (!source.url) {
      throw new Error("github_url source requires url.")
    }
    return extractGithubUrl(source.url)
  }

  if (!source.buffer) {
    throw new Error("file source requires buffer.")
  }

  const mime = source.mimeType?.toLowerCase()
  switch (mime) {
    case "application/pdf":
      return extractPdf(source.buffer)
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return extractDocx(source.buffer)
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return extractPptx(source.buffer)
    case "text/plain":
    case "text/markdown":
      return extractPlaintext(source.buffer)
    case "text/html":
      return extractHtml(source.buffer)
    default:
      throw new Error(`Unsupported mimeType: ${source.mimeType ?? "unknown"}`)
  }
}

