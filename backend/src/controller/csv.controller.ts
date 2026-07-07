import { Context } from "hono"
import { CsvProcessRequest, ApiResponse, ProcessResult } from "../interfaces/crm.types"
import { parseCsv } from "../services/csv.parser"
import { processRows } from "../services/batch.processor"
import { CsvParseError, ValidationError } from "../utils/errors"

interface Env {
  AI: {
    run: (model: string, options: { prompt: string; result?: any }) => Promise<{ response?: string }>
  }
}

export async function handleCsvProcess(c: Context): Promise<Response> {
  try {
    const body: CsvProcessRequest = await c.req.json()

    if (!body.csv || typeof body.csv !== "string") {
      return c.json<ApiResponse>(
        { success: false, error: "Missing required field: 'csv' must be a non-empty string" },
        400,
      )
    }

    if (body.csv.length > 10 * 1024 * 1024) {
      return c.json<ApiResponse>(
        { success: false, error: "CSV content exceeds maximum size of 10MB" },
        413,
      )
    }

    const { headers, rows } = parseCsv(body.csv)

    if (rows.length === 0) {
      return c.json<ApiResponse>(
        { success: false, error: "CSV has no data rows" },
        400,
      )
    }

    const env = c.env as Env
    const result: ProcessResult = await processRows(env, headers, rows)

    return c.json<ApiResponse>({ success: true, data: result })
  } catch (error) {
    if (error instanceof CsvParseError) {
      return c.json<ApiResponse>({ success: false, error: error.message }, 400)
    }

    if (error instanceof ValidationError) {
      return c.json<ApiResponse>({ success: false, error: error.message }, 400)
    }

    console.error("CSV processing error:", error)
    return c.json<ApiResponse>(
      { success: false, error: "Internal server error during CSV processing" },
      500,
    )
  }
}
