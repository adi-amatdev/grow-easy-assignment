import { describe, it, expect } from "vitest"
import { getPrompt, buildExtractionPrompt } from "../../prompts/loader"

describe("getPrompt", () => {
  it("returns v1 prompt by default", () => {
    const prompt = getPrompt()
    expect(prompt.extraction).toBeTruthy()
    expect(prompt.rules).toBeTruthy()
  })

  it("returns v1 prompt explicitly", () => {
    const prompt = getPrompt("v1")
    expect(prompt.extraction).toContain("CRM data extraction assistant")
    expect(prompt.rules).toContain("GOOD_LEAD_FOLLOW_UP")
  })

  it("throws for unknown version", () => {
    expect(() => getPrompt("v999")).toThrow("Prompt version")
  })
})

describe("buildExtractionPrompt", () => {
  it("includes headers in the prompt", () => {
    const prompt = buildExtractionPrompt(
      [{ name: "John" }],
      ["name"],
    )
    expect(prompt).toContain('"name"')
  })

  it("includes row data in the prompt", () => {
    const prompt = buildExtractionPrompt(
      [{ name: "John", email: "john@test.com" }],
      ["name", "email"],
    )
    expect(prompt).toContain("John")
    expect(prompt).toContain("john@test.com")
  })

  it("includes CRM field names", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("created_at")
    expect(prompt).toContain("crm_status")
    expect(prompt).toContain("data_source")
    expect(prompt).toContain("mobile_without_country_code")
  })

  it("includes allowed enum values", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("GOOD_LEAD_FOLLOW_UP")
    expect(prompt).toContain("DID_NOT_CONNECT")
    expect(prompt).toContain("BAD_LEAD")
    expect(prompt).toContain("SALE_DONE")
    expect(prompt).toContain("leads_on_demand")
    expect(prompt).toContain("meridian_tower")
  })

  it("includes column mapping instructions", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("Column names may vary")
  })

  it("includes skip rule", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("skip")
  })

  it("includes JSON-only output instruction", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("raw JSON")
  })

  it("includes few-shot column mapping examples", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("Contact_Phone")
    expect(prompt).toContain("Prospect_Email")
  })

  it("includes Unicode preservation instructions", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("Unicode")
    expect(prompt).toContain("emoji")
    expect(prompt).toContain("₹")
  })

  it("includes no-truncation instructions", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("Do NOT truncate")
    expect(prompt).toContain("verbatim")
  })

  it("includes invalid data handling instructions", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("Invalid Data")
    expect(prompt).toContain("not-a-date")
    expect(prompt).toContain("not look like a valid email")
    expect(prompt).toContain("non-numeric characters")
  })

  it("includes ISO 8601 date format preference", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("ISO 8601")
    expect(prompt).toContain("2026-06-03T08:00:00.000Z")
  })

  it("includes multiple phones/emails handling instructions", () => {
    const prompt = buildExtractionPrompt([{ name: "John" }], ["name"])
    expect(prompt).toContain("Multiple Emails or Mobile Numbers")
    expect(prompt).toContain("phone_1")
    expect(prompt).toContain("alt_email")
    expect(prompt).toContain("secondary_phone")
    expect(prompt).toContain("work_email")
    expect(prompt).toContain("crm_note")
  })
})
