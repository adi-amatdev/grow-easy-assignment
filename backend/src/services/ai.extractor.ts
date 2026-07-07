import { AiExtractionResponse, Env } from "../interfaces/crm.types"
import { buildExtractionPrompt } from "../../prompts/loader"
import { withExponentialBackoff } from "../utils/retry"
import { AiExtractionError } from "../utils/errors"

const AI_MODEL = "@cf/meta/llama-3.2-3b-instruct"
const MAX_TOKENS = 4096
const AI_TIMEOUT_MS = 20_000

function parseAiResponse(text: string): AiExtractionResponse {
  let cleaned = text.trim()

  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    cleaned = jsonMatch[0]
  }

  let parsed: any
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    throw new Error(`Failed to parse AI response as JSON: ${cleaned.slice(0, 200)}`)
  }

  if (parsed.records && Array.isArray(parsed.records)) {
    return parsed as AiExtractionResponse
  }

  if (parsed.data && Array.isArray(parsed.data)) {
    return { records: parsed.data }
  }

  if (Array.isArray(parsed)) {
    return { records: parsed }
  }

  const recordsKey = Object.keys(parsed).find(
    (k) => Array.isArray(parsed[k]) && parsed[k].length > 0,
  )
  if (recordsKey) {
    return { records: parsed[recordsKey] }
  }

  return { records: [] }
}

function callAiWithTimeout(
  env: Env,
  prompt: string,
  signal: AbortSignal,
): Promise<{ response?: string }> {
  return env.AI.run(AI_MODEL, { prompt, max_tokens: MAX_TOKENS, signal })
}

export async function extractBatch(
  env: Env,
  rows: Record<string, string>[],
  headers: string[],
  batchIndex: number,
  promptVersion: string = "v1",
): Promise<AiExtractionResponse> {
  const prompt = buildExtractionPrompt(rows, headers, promptVersion)

  const result = await withExponentialBackoff(async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS)
    let response: { response?: string }
    try {
      response = await callAiWithTimeout(env, prompt, controller.signal)
    } finally {
      clearTimeout(timer)
    }

    const text = response.response
    if (!text) {
      throw new AiExtractionError("Empty response from AI", batchIndex, 0)
    }

    return parseAiResponse(text)
  })

  return result
}

export function extractRecords(
  env: Env,
  rows: Record<string, string>[],
  headers: string[],
  batchIndex: number,
  promptVersion?: string,
): Promise<AiExtractionResponse> {
  return extractBatch(env, rows, headers, batchIndex, promptVersion)
}
