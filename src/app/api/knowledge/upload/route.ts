import path from "node:path"
import { randomUUID } from "node:crypto"

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { NextResponse } from "next/server"

import { SUPPORTED_EXTENSIONS } from "@/lib/extractors"

const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME
const S3_REGION = process.env.S3_REGION || process.env.AWS_REGION

let cachedS3Client: S3Client | null = null

function getS3Client(): S3Client {
  if (cachedS3Client) return cachedS3Client
  if (!S3_REGION) {
    throw new Error("S3_REGION (or AWS_REGION) is required for S3 uploads.")
  }
  cachedS3Client = new S3Client({ region: S3_REGION })
  return cachedS3Client
}

function isSupportedExtension(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase()
  return (SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)
}

function safeFileName(filename: string): string {
  return filename.replace(/[^\w.\-]+/g, "_")
}

export async function POST(request: Request) {
  if (!S3_BUCKET_NAME || !S3_REGION) {
    return NextResponse.json(
      { error: "S3_BUCKET_NAME / S3_REGION are not configured." },
      { status: 500 },
    )
  }

  const formData = await request.formData()
  const file = formData.get("file")

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "multipart/form-data with a file field is required." },
      { status: 400 },
    )
  }

  if (!isSupportedExtension(file.name)) {
    return NextResponse.json(
      {
        error: `Unsupported file format. Allowed: ${SUPPORTED_EXTENSIONS.join(", ")}`,
      },
      { status: 400 },
    )
  }

  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const key = `knowledge-sources/${randomUUID()}-${safeFileName(file.name)}`

  const s3Client = getS3Client()
  await s3Client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: file.type || "application/octet-stream",
    }),
  )

  const fileUrl = `https://${S3_BUCKET_NAME}.s3.${S3_REGION}.amazonaws.com/${key}`

  return NextResponse.json({
    fileUrl,
    mimeType: file.type || "application/octet-stream",
    key,
  })
}

