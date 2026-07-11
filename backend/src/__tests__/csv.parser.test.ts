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
})
