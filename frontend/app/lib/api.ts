import config from "./config"
import type { ApiResponse, CsvData, BatchProgress, ProcessingMode } from "@/app/types"

export async function uploadCsv(
  data: CsvData,
  mode: ProcessingMode,
  signal?: AbortSignal,
  onProgress?: (progress: BatchProgress) => void,
): Promise<ApiResponse> {
  const url = `${config.api.baseUrl}${config.api.endpoints.process}`

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ csv: data.raw, filename: data.filename, mode }),
    signal,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    throw new Error(errorData?.error || `Request failed with status ${response.status}`)
  }

  const contentType = response.headers.get("content-type") || ""

  if (contentType.includes("text/event-stream")) {
    return consumeSSE(response, onProgress)
  }

  return response.json() as Promise<ApiResponse>
}

async function consumeSSE(
  response: Response,
  onProgress?: (progress: BatchProgress) => void,
): Promise<ApiResponse> {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })

    const parts = buffer.split("\n\n")
    buffer = parts.pop() || ""

    for (const part of parts) {
      const lines = part.split("\n")
      let eventType = ""
      let eventData = ""

      for (const line of lines) {
        if (line.startsWith("event: ")) eventType = line.slice(7)
        else if (line.startsWith("data: ")) eventData = line.slice(6)
      }

      if (!eventType || !eventData) continue

      const parsed = JSON.parse(eventData)

      if (eventType === "progress") {
        onProgress?.(parsed as BatchProgress)
      } else if (eventType === "complete") {
        return parsed as ApiResponse
      } else if (eventType === "error") {
        return parsed as ApiResponse
      }
    }
  }

  throw new Error("Stream ended without completion event")
}

export async function pollBatchStatus(
  batchId: string,
  signal?: AbortSignal,
): Promise<{ status: string; progress?: { completed: number; total: number; failed: number }; data?: ApiResponse }> {
  const url = `${config.api.baseUrl}/api/csv/batch/${batchId}`

  const response = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    signal,
  })

  if (!response.ok) {
    throw new Error(`Failed to poll batch status: ${response.status}`)
  }

  return response.json()
}
