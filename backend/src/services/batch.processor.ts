import {
  CrmRecord,
  SkippedRow,
  ProcessResult,
  Env,
  BatchJob,
  ProcessingMode,
} from "../interfaces/crm.types"
import {
  extractBatchSync,
  buildBatchJsonl,
  uploadBatchFile,
  createBatch,
  pollBatchUntilComplete,
  downloadBatchResults,
} from "./ai.extractor"
import { validateRow } from "../validators/record.validator"
import { validateExtractedRecord, ValidationError } from "../validators/output.validator"

const BATCH_SIZE = 5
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

export interface StreamProgress {
  status: string
  completedRequests: number
  totalRequests: number
  phase: "uploading" | "processing" | "downloading" | "done"
  mode: ProcessingMode
}

// ─── Shared: validate + split into batches ──────────────────────

function prepareRows(
  rows: Record<string, string>[],
): { validRows: { row: Record<string, string>; index: number }[]; skipped: SkippedRow[] } {
  const validRows: { row: Record<string, string>; index: number }[] = []
  const skipped: SkippedRow[] = []

  for (let i = 0; i < rows.length; i++) {
    const { valid, skipped: skipInfo } = validateRow(rows[i], i + 1)
    if (valid) {
      validRows.push({ row: rows[i], index: i })
    } else if (skipInfo) {
      skipped.push(skipInfo)
    }
  }

  return { validRows, skipped }
}

function buildBatches(validRows: { row: Record<string, string>; index: number }[]): Record<string, string>[][] {
  const batches: Record<string, string>[][] = []
  const onlyRows = validRows.map((v) => v.row)
  for (let i = 0; i < onlyRows.length; i += BATCH_SIZE) {
    batches.push(onlyRows.slice(i, i + BATCH_SIZE))
  }
  return batches
}

// ─── Fast (Synchronous) Mode ────────────────────────────────────

async function processBatchFast(
  env: Env,
  batch: Record<string, string>[],
  headers: string[],
  batchIndex: number,
): Promise<{ records: CrmRecord[]; errors: SkippedRow[] }> {
  const records: CrmRecord[] = []
  const errors: SkippedRow[] = []

  let result
  try {
    result = await extractBatchSync(env, batch, headers, batchIndex)
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown AI extraction error"
    for (let i = 0; i < batch.length; i++) {
      errors.push({ row: batchIndex * BATCH_SIZE + i + 1, reason: `AI extraction failed: ${msg}` })
    }
    return { records, errors }
  }

  if (result.records) {
    for (let i = 0; i < result.records.length; i++) {
      const record = result.records[i]
      const inputRow = batch[i] || {}
      const rowNumber = batchIndex * BATCH_SIZE + i + 1

      stripInventedValues(record, inputRow)

      const validationErrors = validateExtractedRecord(record, rowNumber)
      if (validationErrors.length > 0) {
        errors.push({ row: rowNumber, reason: validationErrors.map((e) => `${e.field}: ${e.message}`).join("; ") })
        continue
      }

      if ((record as any).skip) {
        errors.push({ row: rowNumber, reason: (record as any).skip_reason || "Skipped by AI extraction rules" })
        continue
      }

      records.push(record)
    }
  }

  return { records, errors }
}

async function withConcurrencyLimit<T>(
  tasks: (() => Promise<T>)[],
  limit: number,
  onTaskComplete?: (index: number, result: T) => void,
): Promise<T[]> {
  const results: T[] = []
  let index = 0

  async function worker(): Promise<void> {
    while (index < tasks.length) {
      const i = index++
      results[i] = await tasks[i]()
      onTaskComplete?.(i, results[i])
    }
  }

  const workers = Array.from({ length: Math.min(limit, tasks.length) }, () => worker())
  await Promise.all(workers)
  return results
}

async function processFast(
  env: Env,
  headers: string[],
  rows: Record<string, string>[],
  onProgress?: (progress: StreamProgress) => void,
): Promise<ProcessResult> {
  const startTime = Date.now()
  const { validRows, skipped } = prepareRows(rows)

  if (validRows.length === 0) {
    return { processed: [], skipped, summary: { total: rows.length, processed: 0, skipped: skipped.length, errors: 0, processing_time_ms: 0 } }
  }

  const batches = buildBatches(validRows)
  let completedBatches = 0
  let processedSoFar = 0

  const batchTasks = batches.map((batch, index) => () => processBatchFast(env, batch, headers, index))

  const batchResults = await withConcurrencyLimit(batchTasks, MAX_CONCURRENT_BATCHES, (_i, result) => {
    completedBatches++
    processedSoFar += result.records.length
    onProgress?.({
      status: `batch ${completedBatches}/${batches.length}`,
      completedRequests: processedSoFar,
      totalRequests: validRows.length,
      phase: "processing",
      mode: "fast",
    })
  })

  const processed: CrmRecord[] = []
  for (const result of batchResults) {
    processed.push(...result.records)
    skipped.push(...result.errors)
  }

  onProgress?.({ status: "done", completedRequests: processed.length, totalRequests: validRows.length, phase: "done", mode: "fast" })

  return {
    processed,
    skipped,
    summary: { total: rows.length, processed: processed.length, skipped: skipped.length, errors: 0, processing_time_ms: Date.now() - startTime },
  }
}

// ─── Batch API Mode ─────────────────────────────────────────────

async function processBatchAPI(
  env: Env,
  headers: string[],
  rows: Record<string, string>[],
  onProgress?: (progress: StreamProgress) => void,
): Promise<BatchJob> {
  const { validRows, skipped } = prepareRows(rows)

  if (validRows.length === 0) {
    return {
      batchId: "", status: "completed", createdAt: Date.now(),
      totalRequests: 0, completedRequests: 0, failedRequests: 0,
      outputFileId: null, errorFileId: null,
      result: { processed: [], skipped, summary: { total: rows.length, processed: 0, skipped: skipped.length, errors: 0, processing_time_ms: 0 } },
    }
  }

  const batchRows = validRows.map((v) => v.row)
  const jsonl = buildBatchJsonl(batchRows, headers)

  onProgress?.({ status: "uploading", completedRequests: 0, totalRequests: batchRows.length, phase: "uploading", mode: "batch" })
  const fileId = await uploadBatchFile(env, jsonl)

  onProgress?.({ status: "creating_batch", completedRequests: 0, totalRequests: batchRows.length, phase: "uploading", mode: "batch" })
  const batchId = await createBatch(env, fileId)

  const { outputFileId, errorFileId } = await pollBatchUntilComplete(env, batchId, (status, completed, total) => {
    onProgress?.({ status, completedRequests: completed, totalRequests: total, phase: "processing", mode: "batch" })
  })

  onProgress?.({ status: "downloading", completedRequests: batchRows.length, totalRequests: batchRows.length, phase: "downloading", mode: "batch" })

  const aiResults = await downloadBatchResults(env, outputFileId)

  const processed: CrmRecord[] = []
  const processErrors: SkippedRow[] = []

  for (const { row, index } of validRows) {
    const customId = `row-${index}`
    const record = aiResults.get(customId)

    if (!record) { processErrors.push({ row: index + 1, reason: "No result returned from AI" }); continue }

    stripInventedValues(record, row)

    const validationErrors = validateExtractedRecord(record, index + 1)
    if (validationErrors.length > 0) {
      processErrors.push({ row: index + 1, reason: validationErrors.map((e) => `${e.field}: ${e.message}`).join("; ") })
      continue
    }

    if ((record as any).skip) {
      processErrors.push({ row: index + 1, reason: (record as any).skip_reason || "Skipped by AI extraction rules" })
      continue
    }

    processed.push(record)
  }

  skipped.push(...processErrors)
  onProgress?.({ status: "done", completedRequests: batchRows.length, totalRequests: batchRows.length, phase: "done", mode: "batch" })

  return {
    batchId, status: "completed", createdAt: Date.now(),
    totalRequests: batchRows.length, completedRequests: batchRows.length, failedRequests: processErrors.length,
    outputFileId, errorFileId,
    result: { processed, skipped, summary: { total: rows.length, processed: processed.length, skipped: skipped.length, errors: 0, processing_time_ms: 0 } },
  }
}

// ─── Public entry point ─────────────────────────────────────────

export async function processRows(
  env: Env,
  headers: string[],
  rows: Record<string, string>[],
  mode: ProcessingMode,
  onProgress?: (progress: StreamProgress) => void,
): Promise<{ result?: ProcessResult; batchId?: string }> {
  if (mode === "fast") {
    const result = await processFast(env, headers, rows, onProgress)
    return { result }
  }

  const job = await processBatchAPI(env, headers, rows, onProgress)
  if (job.result) {
    return { result: job.result }
  }
  return { batchId: job.batchId }
}
