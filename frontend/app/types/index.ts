export interface CsvData {
  headers: string[];
  rows: string[][];
}

export interface ParsedRecord {
  [key: string]: string;
}

export interface SkippedRecord {
  row: number;
  reason: string;
}

export interface ApiResponse {
  success: boolean;
  data: {
    imported: ParsedRecord[];
    skipped: SkippedRecord[];
    totalImported: number;
    totalSkipped: number;
  };
}

export type Step = "upload" | "preview" | "processing" | "results";
