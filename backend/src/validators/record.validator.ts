import { SkippedRow } from "../interfaces/crm.types"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /[\d]{4,}/

function hasValue(value: string | undefined | null): boolean {
  return typeof value === "string" && value.trim().length > 0
}

export function hasEmail(record: Record<string, string>): boolean {
  return Object.values(record).some((v) => EMAIL_REGEX.test(v.trim()))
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
        reason: "No email or mobile number found",
        data: record,
      },
    }
  }

  return { valid: true }
}
