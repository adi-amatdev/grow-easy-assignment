import { CsvParseError } from "../utils/errors"

export interface ParseResult {
  headers: string[]
  rows: Record<string, string>[]
}

export function parseCsv(csvText: string): ParseResult {
  if (!csvText || csvText.trim().length === 0) {
    throw new CsvParseError("CSV content is empty")
  }

  const lines = splitLines(csvText)
  if (lines.length < 2) {
    throw new CsvParseError("CSV must have at least a header row and one data row")
  }

  const headers = parseLine(lines[0])
  if (headers.length === 0) {
    throw new CsvParseError("CSV header row is empty")
  }

  const rows: Record<string, string>[] = []
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (line.length === 0) continue

    const values = parseLine(line)

    const record: Record<string, string> = {}
    for (let j = 0; j < headers.length; j++) {
      record[headers[j]] = j < values.length ? values[j].trim() : ""
    }

    rows.push(record)
  }

  return { headers, rows }
}

function splitLines(text: string): string[] {
  const lines: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const nextChar = text[i + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === "\n" && !inQuotes) {
      lines.push(current)
      current = ""
    } else if (char === "\r" && !inQuotes) {
      if (nextChar === "\n") i++
      lines.push(current)
      current = ""
    } else {
      current += char
    }
  }

  if (current.length > 0 || text.endsWith("\n")) {
    lines.push(current)
  }

  return lines
}

function parseLine(line: string): string[] {
  const values: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    const nextChar = line[i + 1]

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === "," && !inQuotes) {
      values.push(current)
      current = ""
    } else {
      current += char
    }
  }

  values.push(current)
  return values
}
