import OpenAI from "openai"
import { AiExtractionResponse, CrmRecord, Env } from "../interfaces/crm.types"
import { buildExtractionPrompt } from "../../prompts/loader"
import { withExponentialBackoff } from "../utils/retry"
import { AiExtractionError } from "../utils/errors"

const MODEL = "gpt-4o-mini"
const MAX_OUTPUT_TOKENS = 4096
const SYNC_TIMEOUT_MS = 30_000
const POLL_INTERVAL_MS = 3_000
const MAX_POLL_ATTEMPTS = 200

function getClient(env: Env): OpenAI {
  return new OpenAI({ apiKey: env.OPENAI_API_KEY })
}

function parseAiResponse(text: string): AiExtractionResponse {
  let cleaned = text.trim()
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
  if (jsonMatch) cleaned = jsonMatch[0]

  let parsed: any
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    throw new Error(`Failed to parse AI response as JSON: ${cleaned.slice(0, 200)}`)
  }

  if (parsed.records && Array.isArray(parsed.records)) return parsed as AiExtractionResponse
  if (parsed.data && Array.isArray(parsed.data)) return { records: parsed.data }
  if (Array.isArray(parsed)) return { records: parsed }

  const recordsKey = Object.keys(parsed).find(
    (k) => Array.isArray(parsed[k]) && parsed[k].length > 0,
  )
  if (recordsKey) return { records: parsed[recordsKey] }

  return { records: [] }
}

export function extractOutputText(body: any): string | null {
  if (body.output && Array.isArray(body.output)) {
    for (const block of body.output) {
      if (block.type === "message" && Array.isArray(block.content)) {
        for (const content of block.content) {
          if (content.type === "output_text" && content.text) {
            return content.text
          }
        }
      }
    }
  }

  if (body.choices && Array.isArray(body.choices)) {
    for (const choice of body.choices) {
      if (choice.message?.content) return choice.message.content
    }
  }

  return null
}

// ─── Fast (Synchronous) Mode ────────────────────────────────────

export async function extractBatchSync(
  env: Env,
  rows: Record<string, string>[],
  headers: string[],
  batchIndex: number,
  promptVersion: string = "v1",
): Promise<AiExtractionResponse> {
  const prompt = buildExtractionPrompt(rows, headers, promptVersion)

  const result = await withExponentialBackoff(async () => {
    const client = getClient(env)
    const response = await client.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: MAX_OUTPUT_TOKENS,
      temperature: 0.1,
    })

    const text = response.choices[0]?.message?.content
    if (!text) {
      throw new AiExtractionError("Empty response from AI", batchIndex, 0)
    }

    return parseAiResponse(text)
  })

  return result
}

// ─── Batch API Mode ─────────────────────────────────────────────

export function buildBatchJsonl(
  rows: Record<string, string>[],
  headers: string[],
  promptVersion: string = "v1",
): string {
  const lines: string[] = []

  for (let i = 0; i < rows.length; i++) {
    const prompt = buildExtractionPrompt([rows[i]], headers, promptVersion)
    const request = {
      custom_id: `row-${i}`,
      method: "POST",
      url: "/v1/responses",
      body: {
        model: MODEL,
        input: prompt,
        max_output_tokens: MAX_OUTPUT_TOKENS,
        temperature: 0.1,
      },
    }
    lines.push(JSON.stringify(request))
  }

  return lines.join("\n")
}

export async function uploadBatchFile(
  env: Env,
  jsonlContent: string,
): Promise<string> {
  const client = getClient(env)
  const file = new File([jsonlContent], "batch_input.jsonl", {
    type: "application/jsonl",
  })

  const uploaded = await client.files.create({
    file,
    purpose: "batch",
  })

  return uploaded.id
}

export async function createBatch(
  env: Env,
  fileId: string,
): Promise<string> {
  const client = getClient(env)
  const batch = await client.batches.create({
    input_file_id: fileId,
    endpoint: "/v1/responses",
    completion_window: "24h",
  })

  return batch.id
}

export async function retrieveBatch(
  env: Env,
  batchId: string,
) {
  const client = getClient(env)
  return client.batches.retrieve(batchId)
}

export async function downloadBatchResults(
  env: Env,
  outputFileId: string,
): Promise<Map<string, CrmRecord>> {
  const client = getClient(env)
  const response = await client.files.content(outputFileId)
  const text = await response.text()

  const results = new Map<string, CrmRecord>()

  for (const line of text.split("\n")) {
    if (!line.trim()) continue

    const entry = JSON.parse(line)
    const customId = entry.custom_id

    if (entry.error) continue

    const body = entry.response?.body
    if (!body) continue

    const outputText = extractOutputText(body)
    if (!outputText) continue

    try {
      const extracted = parseAiResponse(outputText)
      if (extracted.records.length > 0) {
        results.set(customId, extracted.records[0])
      }
    } catch {
      continue
    }
  }

  return results
}

export async function pollBatchUntilComplete(
  env: Env,
  batchId: string,
  onProgress?: (status: string, completed: number, total: number) => void,
): Promise<{ outputFileId: string; errorFileId: string | null }> {
  for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
    const batch = await retrieveBatch(env, batchId)

    const completed = batch.request_counts?.completed ?? 0
    const total = batch.request_counts?.total ?? 0

    onProgress?.(batch.status, completed, total)

    if (batch.status === "completed") {
      return {
        outputFileId: batch.output_file_id!,
        errorFileId: batch.error_file_id,
      }
    }

    if (batch.status === "failed" || batch.status === "expired" || batch.status === "cancelled") {
      throw new AiExtractionError(
        `Batch ${batch.status}: ${JSON.stringify(batch.errors || [])}`,
        0,
        0,
      )
    }

    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS))
  }

  throw new AiExtractionError("Batch polling timed out", 0, 0)
}
