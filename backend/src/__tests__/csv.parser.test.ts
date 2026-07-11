import { describe, it, expect } from "vitest"
import { parseCsv } from "../services/csv.parser"
import { CsvParseError } from "../utils/errors"

describe("parseCsv", () => {
  it("parses a basic CSV", () => {
    const csv = "name,email\nJohn,john@test.com\nJane,jane@test.com"
    const result = parseCsv(csv)

    expect(result.headers).toEqual(["name", "email"])
    expect(result.rows).toEqual([
      { name: "John", email: "john@test.com" },
      { name: "Jane", email: "jane@test.com" },
    ])
  })

  it("handles quoted fields with commas", () => {
    const csv = 'name,company\nJohn,"Acme, Inc"\nJane,"Bee, LLC"'
    const result = parseCsv(csv)

    expect(result.rows[0].company).toBe("Acme, Inc")
    expect(result.rows[1].company).toBe("Bee, LLC")
  })

  it("handles escaped quotes (double quotes)", () => {
    const csv = 'name,note\nJohn,"He said ""hello"""'
    const result = parseCsv(csv)

    expect(result.rows[0].note).toBe('He said "hello"')
  })

  it("handles CRLF line endings", () => {
    const csv = "name,email\r\nJohn,john@test.com\r\nJane,jane@test.com"
    const result = parseCsv(csv)

    expect(result.rows).toHaveLength(2)
    expect(result.rows[0].name).toBe("John")
  })

  it("handles LF line endings", () => {
    const csv = "name,email\nJohn,john@test.com\nJane,jane@test.com"
    const result = parseCsv(csv)

    expect(result.rows).toHaveLength(2)
  })

  it("skips empty lines", () => {
    const csv = "name,email\nJohn,john@test.com\n\nJane,jane@test.com\n"
    const result = parseCsv(csv)

    expect(result.rows).toHaveLength(2)
    expect(result.rows[1].name).toBe("Jane")
  })

  it("handles trailing newline", () => {
    const csv = "name,email\nJohn,john@test.com\n"
    const result = parseCsv(csv)

    expect(result.rows).toHaveLength(1)
  })

  it("handles missing values (shorter rows)", () => {
    const csv = "name,email,phone\nJohn,john@test.com"
    const result = parseCsv(csv)

    expect(result.rows[0]).toEqual({ name: "John", email: "john@test.com", phone: "" })
  })

  it("trims whitespace from values", () => {
    const csv = "name,email\n  John  ,  john@test.com  "
    const result = parseCsv(csv)

    expect(result.rows[0].name).toBe("John")
    expect(result.rows[0].email).toBe("john@test.com")
  })

  it("throws on empty CSV", () => {
    expect(() => parseCsv("")).toThrow(CsvParseError)
    expect(() => parseCsv("   ")).toThrow(CsvParseError)
  })

  it("throws on headers-only CSV", () => {
    expect(() => parseCsv("name,email")).toThrow(CsvParseError)
  })

  it("throws on single header with no data", () => {
    expect(() => parseCsv("name,email\n")).toThrow(CsvParseError)
  })

  it("handles many columns", () => {
    const csv = "a,b,c,d,e,f,g\n1,2,3,4,5,6,7"
    const result = parseCsv(csv)

    expect(result.headers).toHaveLength(7)
    expect(result.rows[0].a).toBe("1")
    expect(result.rows[0].g).toBe("7")
  })

  it("handles Unicode characters (emojis, non-English scripts)", () => {
    const csv = 'name,note\nஅருண் குமார்,"Emoji test 🏠✨🙏"\nZoë,"Currency ₹50,00,000"'
    const result = parseCsv(csv)

    expect(result.rows[0].name).toBe("அருண் குமார்")
    expect(result.rows[1].note).toBe("Currency ₹50,00,000")
  })

  it("handles very long fields without truncation", () => {
    const longName = "Extremely Long Name That Keeps Going And Going And Going For Testing Field Truncation Behavior"
    const csv = `name,email\n${longName},test@example.com`
    const result = parseCsv(csv)

    expect(result.rows[0].name).toBe(longName)
    expect(result.rows[0].name.length).toBeGreaterThan(50)
  })

  it("handles escaped quotes with Unicode", () => {
    const csv = 'name,note\nZoë,"Client said: ""Send me the brochure ASAP, thanks!"" 🙏 — very keen, budget ~₹50,00,000"'
    const result = parseCsv(csv)

    expect(result.rows[0].note).toContain("🙏")
    expect(result.rows[0].note).toContain("₹50,00,000")
    expect(result.rows[0].note).toContain('"Send me the brochure ASAP, thanks!"')
  })

  it("handles Hindi company names", () => {
    const csv = 'name,company\nTest,राज builders'
    const result = parseCsv(csv)

    expect(result.rows[0].company).toBe("राज builders")
  })

  it("handles invalid data types gracefully", () => {
    const csv = "created_at,name,email,mobile\nnot-a-date,Weird Row,not-an-email,abc123XYZ"
    const result = parseCsv(csv)

    expect(result.rows[0].created_at).toBe("not-a-date")
    expect(result.rows[0].email).toBe("not-an-email")
    expect(result.rows[0].mobile).toBe("abc123XYZ")
  })
})
