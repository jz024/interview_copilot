"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useTrack } from "@/lib/track-context"

type SourceType = "file" | "github_url" | "plaintext"
type SourceStatus = "pending" | "indexing" | "indexed" | "failed"
type Tab = "file" | "github" | "text"

type KnowledgeSourceItem = {
  id: string
  title: string
  sourceType: SourceType
  language: "zh" | "en"
  status: SourceStatus
  chunkCount: number
}

const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".pptx", ".txt", ".md", ".html"]

const STATUS_STYLE: Record<SourceStatus, string> = {
  pending: "bg-slate-500/10 text-slate-700 dark:text-slate-300",
  indexing: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  indexed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  failed: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
}

const TYPE_STYLE: Record<SourceType, string> = {
  file: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  github_url: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
  plaintext: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10)
}

export default function KnowledgePage() {
  const { uiLang } = useTrack()
  const [tab, setTab] = React.useState<Tab>("file")
  const [sources, setSources] = React.useState<KnowledgeSourceItem[]>([
    {
      id: "demo-source-1",
      title: "Redis Notes",
      sourceType: "plaintext",
      language: "zh",
      status: "indexed",
      chunkCount: 18,
    },
  ])
  const [notice, setNotice] = React.useState<string>("")

  const [title, setTitle] = React.useState("")
  const [topic, setTopic] = React.useState("")
  const [language, setLanguage] = React.useState<"zh" | "en">("zh")
  const [roleTrackId, setRoleTrackId] = React.useState("")
  const [githubUrl, setGithubUrl] = React.useState("")
  const [plainText, setPlainText] = React.useState("")
  const [file, setFile] = React.useState<File | null>(null)
  const [busy, setBusy] = React.useState(false)

  async function createSource(payload: Record<string, unknown>) {
    const response = await fetch("/api/knowledge/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    if (!response.ok) {
      throw new Error("create_failed")
    }
    return (await response.json()) as { sourceId: string }
  }

  async function triggerIngest(sourceId: string) {
    const response = await fetch("/api/knowledge/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId }),
    })
    if (!response.ok) {
      throw new Error("ingest_failed")
    }
  }

  async function uploadFileToS3(fileToUpload: File) {
    const formData = new FormData()
    formData.append("file", fileToUpload)
    const response = await fetch("/api/knowledge/upload", {
      method: "POST",
      body: formData,
    })
    if (!response.ok) {
      throw new Error("upload_failed")
    }
    return (await response.json()) as { fileUrl: string; mimeType: string }
  }

  async function onSubmit() {
    setBusy(true)
    setNotice("")
    try {
      let sourceType: SourceType = "plaintext"
      const payload: Record<string, unknown> = {
        title,
        language,
        roleTrackId: roleTrackId || null,
        topic: topic || null,
      }

      if (tab === "file") {
        if (!file) {
          throw new Error("missing_file")
        }
        sourceType = "file"
        const upload = await uploadFileToS3(file)
        payload.fileUrl = upload.fileUrl
        payload.mimeType = upload.mimeType
      } else if (tab === "github") {
        sourceType = "github_url"
        payload.fileUrl = githubUrl
      } else {
        sourceType = "plaintext"
        payload.content = plainText
      }
      payload.sourceType = sourceType

      const { sourceId } = await createSource(payload)
      await triggerIngest(sourceId)

      setSources((prev) => [
        {
          id: sourceId || randomId(),
          title: title || (uiLang === "zh" ? "未命名来源" : "Untitled source"),
          sourceType,
          language,
          status: "indexing",
          chunkCount: 0,
        },
        ...prev,
      ])
      setNotice(
        uiLang === "zh"
          ? "知识源已创建并开始 ingest。"
          : "Source created and ingest started.",
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown_error"
      const explain =
        message === "missing_file"
          ? uiLang === "zh"
            ? "请先选择文件。"
            : "Please select a file first."
          : uiLang === "zh"
            ? "提交失败（API 将在 Step 9 完整接入）。"
            : "Submission failed (API will be fully wired in Step 9)."
      setNotice(explain)
    } finally {
      setBusy(false)
    }
  }

  async function actionReindex(sourceId: string) {
    try {
      await triggerIngest(sourceId)
      setSources((prev) =>
        prev.map((item) =>
          item.id === sourceId ? { ...item, status: "indexing" } : item,
        ),
      )
      setNotice(uiLang === "zh" ? "已触发重新 index。" : "Re-index triggered.")
    } catch {
      setNotice(uiLang === "zh" ? "重新 index 失败。" : "Failed to trigger re-index.")
    }
  }

  function actionDelete(sourceId: string) {
    setSources((prev) => prev.filter((item) => item.id !== sourceId))
    setNotice(uiLang === "zh" ? "已从列表移除（mock）。" : "Removed from list (mock).")
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-6 py-8">
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {uiLang === "zh" ? "知识库管理" : "Knowledge base"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {uiLang === "zh"
            ? "导入资料并触发 embedding + pgvector 索引。"
            : "Import material and trigger embedding + pgvector indexing."}
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>{uiLang === "zh" ? "导入新知识源" : "Import new source"}</CardTitle>
          <CardDescription>
            {uiLang === "zh"
              ? `支持格式：${SUPPORTED_EXTENSIONS.join(" ")}`
              : `Supported: ${SUPPORTED_EXTENSIONS.join(" ")}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="inline-flex rounded-lg border bg-background p-0.5">
            <Button
              type="button"
              size="sm"
              variant={tab === "file" ? "secondary" : "ghost"}
              onClick={() => setTab("file")}
            >
              {uiLang === "zh" ? "上传文件" : "Upload file"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tab === "github" ? "secondary" : "ghost"}
              onClick={() => setTab("github")}
            >
              GitHub URL
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tab === "text" ? "secondary" : "ghost"}
              onClick={() => setTab("text")}
            >
              {uiLang === "zh" ? "粘贴文本" : "Plain text"}
            </Button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1">
              <span className="text-xs text-muted-foreground">
                {uiLang === "zh" ? "标题" : "Title"}
              </span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                placeholder={uiLang === "zh" ? "例如：Redis 面经整理" : "e.g. Redis notes"}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-muted-foreground">Topic</span>
              <input
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="Redis / System Design / Behavioral"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-muted-foreground">
                {uiLang === "zh" ? "语言" : "Language"}
              </span>
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value as "zh" | "en")}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="zh">zh</option>
                <option value="en">en</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs text-muted-foreground">
                {uiLang === "zh" ? "关联 role track（可选）" : "Role track (optional)"}
              </span>
              <input
                value={roleTrackId}
                onChange={(event) => setRoleTrackId(event.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="UUID"
              />
            </label>
          </div>

          {tab === "file" && (
            <div className="rounded-lg border border-dashed p-4">
              <label className="block text-sm font-medium">
                {uiLang === "zh" ? "选择文件" : "Choose file"}
              </label>
              <input
                type="file"
                className="mt-2 block w-full text-sm"
                accept={SUPPORTED_EXTENSIONS.join(",")}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {file?.name ??
                  (uiLang === "zh"
                    ? "支持拖拽上传（将在 Step 9 接入上传 API）。"
                    : "Drag-and-drop can be wired in Step 9 upload API.")}
              </p>
            </div>
          )}

          {tab === "github" && (
            <label className="space-y-1">
              <span className="text-xs text-muted-foreground">GitHub URL</span>
              <input
                value={githubUrl}
                onChange={(event) => setGithubUrl(event.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="https://github.com/user/repo/blob/main/file.md"
              />
            </label>
          )}

          {tab === "text" && (
            <label className="space-y-1">
              <span className="text-xs text-muted-foreground">
                {uiLang === "zh" ? "文本内容" : "Text content"}
              </span>
              <textarea
                value={plainText}
                onChange={(event) => setPlainText(event.target.value)}
                rows={8}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                placeholder={
                  uiLang === "zh" ? "粘贴面经、笔记或项目总结…" : "Paste interview notes..."
                }
              />
            </label>
          )}

          <div className="flex items-center gap-3">
            <Button type="button" onClick={() => void onSubmit()} disabled={busy}>
              {busy
                ? uiLang === "zh"
                  ? "提交中…"
                  : "Submitting…"
                : uiLang === "zh"
                  ? "提交并开始 Ingest"
                  : "Submit and start ingest"}
            </Button>
            {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{uiLang === "zh" ? "已有知识源" : "Existing sources"}</CardTitle>
          <CardDescription>
            {uiLang === "zh"
              ? "状态、chunk 数量与操作（重新 index / 删除）"
              : "Status, chunk count, and actions (re-index / delete)"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y rounded-lg border">
            {sources.map((source) => (
              <li
                key={source.id}
                className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium">{source.title}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-[11px] font-medium ${TYPE_STYLE[source.sourceType]}`}
                    >
                      {source.sourceType}
                    </span>
                    <span className="inline-flex rounded-md bg-muted px-2 py-1 text-[11px] font-medium">
                      {source.language}
                    </span>
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-[11px] font-medium ${STATUS_STYLE[source.status]}`}
                    >
                      {source.status}
                    </span>
                    <span className="inline-flex rounded-md bg-muted px-2 py-1 text-[11px] font-medium">
                      chunks: {source.chunkCount}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void actionReindex(source.id)}
                  >
                    {uiLang === "zh" ? "重新 index" : "Re-index"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => actionDelete(source.id)}
                  >
                    {uiLang === "zh" ? "删除" : "Delete"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

