import axios from "axios"
import config from "./config"
import type { ApiResponse, CsvData } from "@/app/types"

export async function uploadCsv(
  data: CsvData,
  signal?: AbortSignal,
): Promise<ApiResponse> {
  const url = `${config.api.baseUrl}${config.api.endpoints.process}`

  const response = await axios.post<ApiResponse>(
    url,
    { csv: data.raw, filename: data.filename },
    {
      timeout: config.api.timeout,
      signal,
      headers: { "Content-Type": "application/json" },
    },
  )

  return response.data
}
