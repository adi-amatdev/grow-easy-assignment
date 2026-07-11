import { SkippedRow } from "../interfaces/crm.types"

const EMAIL_REGEX = /[^\s@]+@[^\s@]+\.[^\s@]+/
const PHONE_REGEX = /[\d]{4,}/

const EXCLUDED_EMAIL_FIELDS = new Set(["lead_owner"])

export function hasEmail(record: Record<string, string>): boolean {
  return Object.entries(record).some(
    ([key, v]) =>
      !EXCLUDED_EMAIL_FIELDS.has(key) && EMAIL_REGEX.test(v.trim()),
  )
}

export function hasMobile(record: Record<string, string>): boolean {
  return Object.values(record).some((v) => PHONE_REGEX.test(v.replace(/\D/g, "")))
}

export function validateRow(
  record: Record<string, string>,
  rowIndex: number,
): { valid: boolean; skipped?: SkippedRow } {
  if (!hasEmail(record) && !hasMobile(record)) {
    return {
      valid: false,
      skipped: {
        row: rowIndex,
        reason: "Record contains neither an email nor a mobile number.",
        data: record,
      },
    }
  }

  return { valid: true }
}
