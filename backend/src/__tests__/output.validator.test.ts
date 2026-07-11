import { describe, it, expect } from "vitest"
import { validateExtractedRecord } from "../validators/output.validator"
import type { CrmRecord } from "../interfaces/crm.types"

function makeRecord(overrides: Partial<CrmRecord> = {}): CrmRecord {
  return {
    created_at: "",
    name: "",
    email: "",
    country_code: "",
    mobile_without_country_code: "",
    company: "",
    city: "",
    state: "",
    country: "",
    lead_owner: "",
    crm_status: "",
    crm_note: "",
    data_source: "",
    possession_time: "",
    description: "",
    ...overrides,
  }
}

describe("validateExtractedRecord", () => {
  it("returns no errors for a valid record", () => {
    const record = makeRecord({
      crm_status: "GOOD_LEAD_FOLLOW_UP",
      data_source: "leads_on_demand",
      created_at: "2026-05-13 14:20:48",
      email: "john@test.com",
    })
    expect(validateExtractedRecord(record, 1)).toEqual([])
  })

  it("returns no errors for a record with empty optional fields", () => {
    const record = makeRecord({ email: "john@test.com" })
    expect(validateExtractedRecord(record, 1)).toEqual([])
  })

  describe("crm_status validation", () => {
    it("accepts all valid CRM status values", () => {
      const statuses = ["GOOD_LEAD_FOLLOW_UP", "DID_NOT_CONNECT", "BAD_LEAD", "SALE_DONE"]
      for (const status of statuses) {
        const record = makeRecord({ crm_status: status as any })
        const errors = validateExtractedRecord(record, 1)
        expect(errors.filter((e) => e.field === "crm_status")).toHaveLength(0)
      }
    })

    it("rejects invalid CRM status", () => {
      const record = makeRecord({ crm_status: "INVALID_STATUS" as any })
      const errors = validateExtractedRecord(record, 1)
      expect(errors).toHaveLength(1)
      expect(errors[0].field).toBe("crm_status")
    })

    it("allows empty crm_status", () => {
      const record = makeRecord({ crm_status: "" })
      const errors = validateExtractedRecord(record, 1)
      expect(errors.filter((e) => e.field === "crm_status")).toHaveLength(0)
    })
  })

  describe("data_source validation", () => {
    it("accepts all valid data source values", () => {
      const sources = ["leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots"]
      for (const source of sources) {
        const record = makeRecord({ data_source: source as any })
        const errors = validateExtractedRecord(record, 1)
        expect(errors.filter((e) => e.field === "data_source")).toHaveLength(0)
      }
    })

    it("rejects invalid data source", () => {
      const record = makeRecord({ data_source: "google_ads" as any })
      const errors = validateExtractedRecord(record, 1)
      expect(errors).toHaveLength(1)
      expect(errors[0].field).toBe("data_source")
    })
  })

  describe("created_at validation", () => {
    it("accepts valid date formats", () => {
      const dates = ["2026-05-13 14:20:48", "2026-05-13", "May 13, 2026", "2026/05/13"]
      for (const date of dates) {
        const record = makeRecord({ created_at: date })
        const errors = validateExtractedRecord(record, 1)
        expect(errors.filter((e) => e.field === "created_at")).toHaveLength(0)
      }
    })

    it("rejects invalid date", () => {
      const record = makeRecord({ created_at: "not-a-date" })
      const errors = validateExtractedRecord(record, 1)
      expect(errors).toHaveLength(1)
      expect(errors[0].field).toBe("created_at")
    })
  })

  describe("email validation", () => {
    it("accepts valid email", () => {
      const record = makeRecord({ email: "john@test.com" })
      const errors = validateExtractedRecord(record, 1)
      expect(errors.filter((e) => e.field === "email")).toHaveLength(0)
    })

    it("rejects invalid email", () => {
      const record = makeRecord({ email: "not-an-email" })
      const errors = validateExtractedRecord(record, 1)
      expect(errors).toHaveLength(1)
      expect(errors[0].field).toBe("email")
    })

    it("allows empty email", () => {
      const record = makeRecord({ email: "" })
      const errors = validateExtractedRecord(record, 1)
      expect(errors.filter((e) => e.field === "email")).toHaveLength(0)
    })
  })

  it("returns multiple errors for multiple invalid fields", () => {
    const record = makeRecord({
      crm_status: "BAD",
      data_source: "INVALID",
      created_at: "bad-date",
      email: "bad-email",
    })
    const errors = validateExtractedRecord(record, 1)
    expect(errors).toHaveLength(4)
  })
})
