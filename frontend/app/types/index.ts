export interface CsvData {
  headers: string[]
  rows: string[][]
  raw: string
  filename?: string
}

export interface CrmRecord {
  created_at: string
  name: string
  email: string
  country_code: string
  mobile_without_country_code: string
  company: string
  city: string
  state: string
  country: string
  lead_owner: string
  crm_status: string
  crm_note: string
  data_source: string
  possession_time: string
  description: string
}

export interface SkippedRecord {
  row: number
  reason: string
}

export interface ProcessResult {
  processed: CrmRecord[]
  skipped: SkippedRecord[]
  summary: {
    total: number
    processed: number
    skipped: number
    errors: number
    processing_time_ms: number
  }
}

export interface ApiResponse {
  success: boolean
  data?: ProcessResult
  error?: string
}

export type ProcessingMode = "fast" | "batch"

export interface BatchProgress {
  status: string
  completedRequests: number
  totalRequests: number
  phase: "uploading" | "processing" | "downloading" | "done"
  mode: ProcessingMode
}

export type Step = "upload" | "preview" | "processing" | "results"
