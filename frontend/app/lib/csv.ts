import type { CsvData } from "@/app/types"

function splitLines(text: string): string[] {
  const lines: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]

    if (char === '"') {
      inQuotes = !inQuotes
      current += char
    } else if (char === "\n" && !inQuotes) {
      lines.push(current)
      current = ""
    } else if (char === "\r" && !inQuotes) {
      if (text[i + 1] === "\n") i++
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
  const fields: string[] = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === "," && !inQuotes) {
      fields.push(current.trim())
      current = ""
    } else {
      current += char
    }
  }
  fields.push(current.trim())
  return fields
}

export function parseCsv(text: string, filename = ""): CsvData {
  const lines = splitLines(text).filter((line) => line.trim().length > 0)

  if (lines.length < 2) {
    throw new Error("CSV must have a header row and at least one data row")
  }

  const headers = parseLine(lines[0])
  const rows = lines.slice(1).map(parseLine)

  return { headers, rows, raw: text, filename }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}
