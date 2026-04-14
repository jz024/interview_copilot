import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from "@aws-sdk/client-bedrock-runtime"

const TITAN_EMBED_MODEL_ID = "amazon.titan-embed-text-v1"
const TITAN_EMBED_DIMENSIONS = 1536

let cachedClient: BedrockRuntimeClient | null = null

function getBedrockClient(): BedrockRuntimeClient {
  if (cachedClient) return cachedClient

  const region = process.env.AWS_REGION
  if (!region) {
    throw new Error("AWS_REGION is not set for Bedrock embedding requests.")
  }

  cachedClient = new BedrockRuntimeClient({ region })
  return cachedClient
}

type TitanEmbeddingResponse = {
  embedding?: number[]
}

export async function getEmbedding(text: string): Promise<number[]> {
  const truncated = text.slice(0, 8000)
  const body = JSON.stringify({
    inputText: truncated,
  })

  const command = new InvokeModelCommand({
    modelId: TITAN_EMBED_MODEL_ID,
    contentType: "application/json",
    accept: "application/json",
    body,
  })

  const client = getBedrockClient()
  const response = await client.send(command)
  if (!response.body) {
    throw new Error("Bedrock embedding response body is empty.")
  }

  const raw = new TextDecoder().decode(response.body)
  let parsed: TitanEmbeddingResponse
  try {
    parsed = JSON.parse(raw) as TitanEmbeddingResponse
  } catch {
    throw new Error("Failed to parse Bedrock embedding response.")
  }

  if (!Array.isArray(parsed.embedding)) {
    throw new Error("Bedrock embedding response does not include an embedding array.")
  }

  if (parsed.embedding.length !== TITAN_EMBED_DIMENSIONS) {
    throw new Error(
      `Unexpected embedding size: got ${parsed.embedding.length}, expected ${TITAN_EMBED_DIMENSIONS}.`,
    )
  }

  return parsed.embedding
}

