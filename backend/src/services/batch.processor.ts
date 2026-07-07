import {
  CrmRecord,
  SkippedRow,
  ProcessResult,
  Env,
} from "../interfaces/crm.types"
import { extractRecords } from "./ai.extractor"
import { validateRow } from "../validators/record.validator"
import { validateExtractedRecord, ValidationError } from "../validators/output.validator"

const BATCH_SIZE = 10
const MAX_CONCURRENT_BATCHES = 3

const CRM_FIELDS = new Set([
  "created_at", "name", "email", "country_code", "mobile_without_country_code",
  "company", "city", "state", "country", "lead_owner", "crm_status",
  "crm_note", "data_source", "possession_time", "description",
])

function stripInventedValues(
  record: CrmRecord,
  inputRow: Record<string, string>,
): void {
  for (const header of Object.keys(inputRow)) {
    if (CRM_FIELDS.has(header) && !inputRow[header] && (record as any)[header]) {
      ;(record as any)[header] = ""
    }
  }
}

async function processBatch(
  env: Env,
  rows: Record<string, string>[],
  headers: string[],
  batchIndex: number,
): Promise<{ records: CrmRecord[]; errors: SkippedRow[] }> {
  const records: CrmRecord[] = []
  const errors: SkippedRow[] = []

  let result
  try {
    result = await extractRecords(env, rows, headers, batchIndex)
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown AI extraction error"
    for (let i = 0; i < rows.length; i++) {
      errors.push({
        row: batchIndex * BATCH_SIZE + i + 1,
        reason: `AI extraction failed: ${msg}`,
      })
    }
    return { records, errors }
  }

  if (result.records) {
    for (let i = 0; i < result.records.length; i++) {
      const record = result.records[i]
      const inputRow = rows[i] || {}
      const rowNumber = batchIndex * BATCH_SIZE + i + 1

      stripInventedValues(record, inputRow)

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
  let index = 0

  async function worker(): Promise<void> {
    while (index < tasks.length) {
      const i = index++
      results[i] = await tasks[i]()
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () => worker())
  await Promise.all(workers)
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
      processed: processed.length,
      skipped: skipped.length,
      errors: 0,
      processing_time_ms: Date.now() - startTime,
    },
  }
}
