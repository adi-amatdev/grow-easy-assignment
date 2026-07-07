import { CrmRecord, AiExtractionResponse } from "../interfaces/crm.types"
import { buildExtractionPrompt } from "../../prompts/loader"
import { withExponentialBackoff } from "../utils/retry"
import { AiExtractionError } from "../utils/errors"

interface Env {
  AI: {
    run: (model: string, options: { prompt: string; result?: any }) => Promise<{ response?: string }>
  }
}

function parseAiResponse(text: string): AiExtractionResponse {
  let cleaned = text.trim()

  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    cleaned = jsonMatch[0]
  }

  try {
    return JSON.parse(cleaned)
  } catch {
    throw new Error(`Failed to parse AI response as JSON: ${cleaned.slice(0, 200)}`)
  }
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
    const response = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      prompt,
    })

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
