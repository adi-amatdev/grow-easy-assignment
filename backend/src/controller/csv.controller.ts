import { Context } from "hono"
import { ApiResponse, ProcessResult, Env, ProcessingMode } from "../interfaces/crm.types"
import { parseCsv } from "../services/csv.parser"
import { processRows } from "../services/batch.processor"
import { retrieveBatch, downloadBatchResults } from "../services/ai.extractor"
import { CsvParseError, ValidationError, AiExtractionError } from "../utils/errors"

export async function handleCsvProcess(c: Context): Promise<Response> {
  let body: { csv?: string; filename?: string; mode?: string }
  try {
    body = await c.req.json()
  } catch {
    return c.json({ success: false, error: "Invalid JSON body" }, 400)
  }

  if (!body.csv || typeof body.csv !== "string") {
    return c.json(
      { success: false, error: "Missing required field: 'csv' must be a non-empty string" },
      400,
    )
  }

  if (body.csv.length > 10 * 1024 * 1024) {
    return c.json(
      { success: false, error: "CSV content exceeds maximum size of 10MB" },
      413,
    )
  }

  const mode: ProcessingMode = body.mode === "batch" ? "batch" : "fast"

  let headers: string[]
  let rows: Record<string, string>[]
  try {
    const parsed = parseCsv(body.csv)
    headers = parsed.headers
    rows = parsed.rows
  } catch (error) {
    const message = error instanceof CsvParseError ? error.message : "Failed to parse CSV"
    return c.json({ success: false, error: message }, 400)
  }

  if (rows.length === 0) {
    return c.json({ success: false, error: "CSV has no data rows" }, 400)
  }

  const env = c.env as Env

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const { result, batchId } = await processRows(env, headers, rows, mode, (progress) => {
          controller.enqueue(encoder.encode(`event: progress\ndata: ${JSON.stringify(progress)}\n\n`))
        })

        if (result) {
          controller.enqueue(encoder.encode(`event: complete\ndata: ${JSON.stringify({ success: true, data: result })}\n\n`))
        } else if (batchId) {
          controller.enqueue(encoder.encode(`event: complete\ndata: ${JSON.stringify({ success: true, data: null, batchId })}\n\n`))
        }
      } catch (error) {
        const message = error instanceof AiExtractionError
          ? error.message
          : error instanceof ValidationError
            ? error.message
            : "Internal server error during CSV processing"
        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ success: false, error: message })}\n\n`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  })
}

export async function handleBatchStatus(c: Context): Promise<Response> {
  const batchId = c.req.param("batchId")

  if (!batchId) {
    return c.json({ success: false, error: "Missing batchId" }, 400)
  }

  const env = c.env as Env

  try {
    const batch = await retrieveBatch(env, batchId)

    const completed = batch.request_counts?.completed ?? 0
    const total = batch.request_counts?.total ?? 0
    const failed = batch.request_counts?.failed ?? 0

    if (batch.status === "completed" && batch.output_file_id) {
      const aiResults = await downloadBatchResults(env, batch.output_file_id)

      const processed: any[] = []
      for (const [, record] of aiResults) {
        processed.push(record)
      }

      return c.json({
        success: true,
        status: batch.status,
        progress: { completed, total, failed },
        data: {
          processed,
          skipped: [],
          summary: { total, processed: processed.length, skipped: 0, errors: failed, processing_time_ms: 0 },
        },
      })
    }

    return c.json({
      success: true,
      status: batch.status,
      progress: { completed, total, failed },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to retrieve batch status"
    return c.json({ success: false, error: message }, 500)
  }
}
