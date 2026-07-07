import {
  CrmRecord,
  SkippedRow,
  ProcessResult,
} from "../interfaces/crm.types"
import { extractRecords } from "./ai.extractor"
import { validateRow } from "../validators/record.validator"
import { validateExtractedRecord, ValidationError } from "../validators/output.validator"

interface Env {
  AI: {
    run: (model: string, options: { prompt: string; result?: any }) => Promise<{ response?: string }>
  }
}

const BATCH_SIZE = 10
const MAX_CONCURRENT_BATCHES = 3

async function processBatch(
  env: Env,
  rows: Record<string, string>[],
  headers: string[],
  batchIndex: number,
): Promise<{ records: CrmRecord[]; errors: SkippedRow[] }> {
  const result = await extractRecords(env, rows, headers, batchIndex)
  const records: CrmRecord[] = []
  const errors: SkippedRow[] = []

  if (result.records) {
    for (let i = 0; i < result.records.length; i++) {
      const record = result.records[i]
      const rowNumber = batchIndex * BATCH_SIZE + i + 1

      const validationErrors: ValidationError[] = validateExtractedRecord(record, rowNumber)
      if (validationErrors.length > 0) {
        errors.push({
          row: rowNumber,
          reason: validationErrors.map((e) => `${e.field}: ${e.message}`).join("; "),
        })
        continue
      }

      if ((record as any).skip) {
        errors.push({
          row: rowNumber,
          reason: (record as any).skip_reason || "Skipped by AI extraction rules",
        })
        continue
      }

      records.push(record)
    }
  }

  if (result.errors) {
    for (const err of result.errors) {
      errors.push({
        row: err.row,
        reason: err.reason,
      })
    }
  }

  return { records, errors }
}

async function withConcurrencyLimit<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
): Promise<T[]> {
  const results: T[] = []
  const executing: Promise<void>[] = []

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i]
    const promise = task().then((result) => {
      results[i] = result
    })

    executing.push(promise)

    if (executing.length >= limit) {
      await Promise.race(executing)
      executing.splice(
        0,
        executing.findIndex((p) => p === promise) + 1,
      )
    }
  }

  await Promise.all(executing)
  return results
}

export async function processRows(
  env: Env,
  headers: string[],
  rows: Record<string, string>[],
): Promise<ProcessResult> {
  const startTime = Date.now()
  const skipped: SkippedRow[] = []
  const validRows: Record<string, string>[] = []

  for (let i = 0; i < rows.length; i++) {
    const { valid, skipped: skipInfo } = validateRow(rows[i], i + 1)
    if (valid) {
      validRows.push(rows[i])
    } else if (skipInfo) {
      skipped.push(skipInfo)
    }
  }

  const batches: Record<string, string>[][] = []
  for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
    batches.push(validRows.slice(i, i + BATCH_SIZE))
  }

  const batchTasks = batches.map((batch, index) => () =>
    processBatch(env, batch, headers, index),
  )

  const batchResults = await withConcurrencyLimit(batchTasks, MAX_CONCURRENT_BATCHES)

  const processed: CrmRecord[] = []
  for (const result of batchResults) {
    processed.push(...result.records)
    skipped.push(...result.errors)
  }

  return {
    processed,
    skipped,
    summary: {
      total: rows.length,
      processed,
      skipped: skipped.length,
      errors: 0,
      processing_time_ms: Date.now() - startTime,
    },
  }
}
