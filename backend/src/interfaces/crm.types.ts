export const CRM_STATUS = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
] as const
export type CrmStatus = (typeof CRM_STATUS)[number]

export const DATA_SOURCES = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
] as const
export type DataSource = (typeof DATA_SOURCES)[number]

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
  crm_status: CrmStatus | ""
  crm_note: string
  data_source: DataSource | ""
  possession_time: string
  description: string
}

export interface SkippedRow {
  row: number
  reason: string
  data?: Record<string, string>
}

export interface ProcessResult {
  processed: CrmRecord[]
  skipped: SkippedRow[]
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

export interface AiExtractionResponse {
  records: CrmRecord[]
  errors?: { row: number; reason: string }[]
}

export interface CsvProcessRequest {
  csv: string
  filename?: string
}

export interface Env {
  AI: {
    run: (model: string, options: { prompt: string; max_tokens?: number; result?: any }) => Promise<{ response?: string }>
  }
}
