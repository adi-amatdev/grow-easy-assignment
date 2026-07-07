export class CsvParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "CsvParseError"
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ValidationError"
  }
}

export class AiExtractionError extends Error {
  constructor(
    message: string,
    public readonly batchIndex: number,
    public readonly retries: number,
  ) {
    super(message)
    this.name = "AiExtractionError"
  }
}
