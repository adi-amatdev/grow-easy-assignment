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
      reason: "No email or mobile number found",
      data: { name: "John", company: "Acme" },
    })
  })

  it("returns skipped for empty record", () => {
    const result = validateRow({}, 1)
    expect(result.valid).toBe(false)
    expect(result.skipped?.reason).toBe("No email or mobile number found")
  })

  it("uses correct row index", () => {
    const result = validateRow({ name: "No contact" }, 42)
    expect(result.skipped?.row).toBe(42)
  })
})
