import axios from "axios";
import config from "./config";
import type { ApiResponse, CsvData } from "@/app/types";

export async function uploadCsv(
  data: CsvData,
  signal?: AbortSignal,
): Promise<ApiResponse> {
  const url = `${config.api.baseUrl}${config.api.endpoints.upload}`;

  const response = await axios.post<ApiResponse>(url, data, {
    timeout: config.api.timeout,
    signal,
    headers: { "Content-Type": "application/json" },
  });

  return response.data;
}

export async function mockUploadCsv(
  data: CsvData,
  signal?: AbortSignal,
): Promise<ApiResponse> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 2000);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

  const imported = data.rows.slice(0, 5).map((row) => {
    const record: Record<string, string> = {};
    data.headers.forEach((header, j) => {
      record[header] = row[j] || "";
    });
    return record;
  });

  const skipped = data.rows.slice(5).map((_, i) => ({
    row: i + 6,
    reason: "Missing required fields",
  }));

  return {
    success: true,
    data: {
      imported,
      skipped,
      totalImported: imported.length,
      totalSkipped: skipped.length,
    },
  };
}
