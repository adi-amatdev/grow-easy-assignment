import { describe, it, expect } from "vitest"
import { hasEmail, hasMobile, validateRow } from "../validators/record.validator"

describe("hasEmail", () => {
  it("returns true when record has an email", () => {
    expect(hasEmail({ email: "john@test.com" })).toBe(true)
  })

  it("returns true when email is in any field", () => {
    expect(hasEmail({ note: "Contact: jane@example.org" })).toBe(true)
  })

  it("returns false when no email exists", () => {
    expect(hasEmail({ name: "John", phone: "12345" })).toBe(false)
  })

  it("returns false for malformed email", () => {
    expect(hasEmail({ email: "not-an-email" })).toBe(false)
  })

  it("returns false for empty record", () => {
    expect(hasEmail({})).toBe(false)
  })

  it("excludes lead_owner field from email scan", () => {
    expect(hasEmail({ lead_owner: "owner@test.com" })).toBe(false)
  })

  it("returns true when email field has valid email even if lead_owner also has one", () => {
    expect(hasEmail({ email: "contact@test.com", lead_owner: "owner@test.com" })).toBe(true)
  })
})

describe("hasMobile", () => {
  it("returns true when record has a phone number", () => {
    expect(hasMobile({ phone: "9876543210" })).toBe(true)
  })

  it("returns true for phone with country code", () => {
    expect(hasMobile({ phone: "+91 9876543210" })).toBe(true)
  })

  it("returns true for formatted phone", () => {
    expect(hasMobile({ phone: "(987) 654-3210" })).toBe(true)
  })

  it("returns true when phone is in any field", () => {
    expect(hasMobile({ note: "Call 5551234567" })).toBe(true)
  })

  it("returns false when no phone exists", () => {
    expect(hasMobile({ name: "John", email: "john@test.com" })).toBe(false)
  })

  it("returns false for short numbers", () => {
    expect(hasMobile({ code: "123" })).toBe(false)
  })

  it("returns false for empty record", () => {
    expect(hasMobile({})).toBe(false)
  })

  it("returns false for non-numeric with only 3 digits", () => {
    expect(hasMobile({ mobile_without_country_code: "abc123XYZ" })).toBe(false)
  })

  it("returns false for invalid country code with no digits", () => {
    expect(hasMobile({ country_code: "??" })).toBe(false)
  })
})

describe("validateRow", () => {
  it("returns valid when email is present", () => {
    const result = validateRow({ name: "John", email: "john@test.com" }, 1)
    expect(result.valid).toBe(true)
    expect(result.skipped).toBeUndefined()
  })

  it("returns valid when mobile is present", () => {
    const result = validateRow({ name: "John", phone: "9876543210" }, 1)
    expect(result.valid).toBe(true)
  })

  it("returns valid when both email and mobile are present", () => {
    const result = validateRow({ name: "John", email: "john@test.com", phone: "9876543210" }, 1)
    expect(result.valid).toBe(true)
  })

  it("returns skipped when neither email nor mobile", () => {
    const result = validateRow({ name: "John", company: "Acme" }, 5)
    expect(result.valid).toBe(false)
    expect(result.skipped).toEqual({
      row: 5,
      reason: "Record contains neither an email nor a mobile number.",
      data: { name: "John", company: "Acme" },
    })
  })

  it("returns skipped for empty record", () => {
    const result = validateRow({}, 1)
    expect(result.valid).toBe(false)
    expect(result.skipped?.reason).toBe("Record contains neither an email nor a mobile number.")
  })

  it("uses correct row index", () => {
    const result = validateRow({ name: "No contact" }, 42)
    expect(result.skipped?.row).toBe(42)
  })

  it("skips row when email is invalid and lead_owner email is excluded", () => {
    const result = validateRow({
      email: "not-an-email",
      lead_owner: "owner@test.com",
      mobile_without_country_code: "abc123XYZ",
      country_code: "??",
    }, 4)
    expect(result.valid).toBe(false)
    expect(result.skipped?.row).toBe(4)
    expect(result.skipped?.reason).toBe("Record contains neither an email nor a mobile number.")
  })

  it("validates row with unicode email", () => {
    const result = validateRow({ email: "арюн@example.com" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with unicode name and email", () => {
    const result = validateRow({ name: "அருண் குமார்", email: "arun.kumar@example.com" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with phone in alt_mobile column", () => {
    const result = validateRow({ name: "John", alt_mobile: "9876543210" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with phone in secondary_phone column", () => {
    const result = validateRow({ name: "John", secondary_phone: "9876543210" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with email in work_email column", () => {
    const result = validateRow({ name: "John", work_email: "john@corp.com" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with multiple phone columns present", () => {
    const result = validateRow({
      name: "John",
      phone_1: "9876543210",
      phone_2: "9876543211",
    }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with multiple email columns present", () => {
    const result = validateRow({
      name: "John",
      email: "john@personal.com",
      work_email: "john@corp.com",
    }, 1)
    expect(result.valid).toBe(true)
  })

  it("skips row with only lead_owner email and invalid phones", () => {
    const result = validateRow({
      name: "John",
      lead_owner: "owner@test.com",
      phone_1: "abc",
      phone_2: "xyz",
    }, 1)
    expect(result.valid).toBe(false)
  })

  it("validates row with phone in crm_note field", () => {
    const result = validateRow({ name: "John", crm_note: "Call 5551234567" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with email in crm_note field", () => {
    const result = validateRow({ name: "John", crm_note: "Contact: jane@example.org" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with phone in contact_phone column", () => {
    const result = validateRow({ name: "John", contact_phone: "9876543210" }, 1)
    expect(result.valid).toBe(true)
  })

  it("validates row with phone in mobile_no column", () => {
    const result = validateRow({ name: "John", mobile_no: "9876543210" }, 1)
    expect(result.valid).toBe(true)
  })
})
