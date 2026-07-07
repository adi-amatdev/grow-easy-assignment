import { CrmRecord, CRM_STATUS, DATA_SOURCES } from "../interfaces/crm.types"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface ValidationError {
  field: string
  message: string
}

export function validateExtractedRecord(record: CrmRecord, rowIndex: number): ValidationError[] {
  const errors: ValidationError[] = []

  if (record.crm_status && !CRM_STATUS.includes(record.crm_status as any)) {
    errors.push({
      field: "crm_status",
      message: `Invalid CRM status: "${record.crm_status}". Allowed: ${CRM_STATUS.join(", ")}`,
    })
  }

  if (record.data_source && !DATA_SOURCES.includes(record.data_source as any)) {
    errors.push({
      field: "data_source",
      message: `Invalid data source: "${record.data_source}". Allowed: ${DATA_SOURCES.join(", ")}`,
    })
  }

  if (record.created_at && isNaN(new Date(record.created_at).getTime())) {
    errors.push({
      field: "created_at",
      message: `Invalid date: "${record.created_at}". Must be parseable by new Date()`,
    })
  }

  if (record.email && !EMAIL_REGEX.test(record.email)) {
    errors.push({
      field: "email",
      message: `Invalid email format: "${record.email}"`,
    })
  }

  return errors
}
