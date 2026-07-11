"use client"

import { useCallback, useRef, useState } from "react"
import Header from "@/app/components/Header"
import Hero from "@/app/components/Hero"
import DropZone from "@/app/components/DropZone"
import DataTable from "@/app/components/DataTable"
import { parseCsv } from "@/app/lib/csv"
import { uploadCsv, pollBatchStatus } from "@/app/lib/api"
import type { CsvData, ApiResponse, Step, BatchProgress, ProcessingMode } from "@/app/types"

export default function Home() {
  const [step, setStep] = useState<Step>("upload")
  const [csvData, setCsvData] = useState<CsvData | null>(null)
  const [result, setResult] = useState<ApiResponse | null>(null)
  const [fileName, setFileName] = useState<string>("")
  const [error, setError] = useState<string>("")
  const [progress, setProgress] = useState<BatchProgress | null>(null)
  const [mode, setMode] = useState<ProcessingMode>("fast")
  const abortRef = useRef<AbortController | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const processingStartedAt = useRef<number>(0)
  const MIN_DISPLAY_MS = 1500

  const handleFile = useCallback((file: File) => {
    setError("")
    setResult(null)
    setProgress(null)

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string
        const data = parseCsv(text, file.name)
        setCsvData(data)
        setFileName(file.name)
        setStep("preview")
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to parse CSV file",
        )
      }
    }
    reader.onerror = () => setError("Failed to read file")
    reader.readAsText(file)
  }, [])

  const startPolling = useCallback((batchId: string) => {
    const poll = async () => {
      try {
        const status = await pollBatchStatus(batchId, abortRef.current?.signal)

        if (status.status === "completed" && status.data) {
          if (pollRef.current) clearInterval(pollRef.current)
          setResult(status.data)
          setProgress(null)
          setStep("results")
        } else if (status.status === "failed" || status.status === "expired" || status.status === "cancelled") {
          if (pollRef.current) clearInterval(pollRef.current)
          throw new Error(`Batch ${status.status}`)
        } else if (status.progress) {
          setProgress({
            status: status.status,
            completedRequests: status.progress.completed,
            totalRequests: status.progress.total,
            phase: "processing",
            mode: "batch",
          })
        }
      } catch (err) {
        if (pollRef.current) clearInterval(pollRef.current)
        setError(err instanceof Error ? err.message : "Failed to poll batch status")
        setStep("preview")
        setProgress(null)
      }
    }

    poll()
    pollRef.current = setInterval(poll, 3000)
  }, [])

  const handleConfirm = useCallback(async () => {
    if (!csvData) return
    setStep("processing")
    setError("")
    setProgress(null)
    processingStartedAt.current = Date.now()

    abortRef.current = new AbortController()
    try {
      const res = await uploadCsv(
        csvData,
        mode,
        abortRef.current.signal,
        (p) => setProgress(p),
      )

      if (!res.success) {
        throw new Error(res.error || "Failed to process CSV")
      }

      if (res.data) {
        const elapsed = Date.now() - processingStartedAt.current
        const remaining = Math.max(0, MIN_DISPLAY_MS - elapsed)
        if (remaining > 0) {
          await new Promise((r) => setTimeout(r, remaining))
        }
        setResult(res)
        setProgress(null)
        setStep("results")
      } else {
        const batchId = "batchId" in res ? (res as { batchId: string }).batchId : null
        if (batchId) {
          startPolling(batchId)
        } else {
          throw new Error("No batch ID returned")
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return
      setError(err instanceof Error ? err.message : "Failed to process CSV. Please try again.")
      setStep("preview")
      setProgress(null)
    }
  }, [csvData, mode, startPolling])

  const handleReset = useCallback(() => {
    abortRef.current?.abort()
    if (pollRef.current) clearInterval(pollRef.current)
    setStep("upload")
    setCsvData(null)
    setResult(null)
    setFileName("")
    setError("")
    setProgress(null)
  }, [])

  const data = result?.data

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <Hero />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-16">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
            {error}
          </div>
        )}

        {step === "upload" && (
          <DropZone onFile={handleFile} />
        )}

        {step === "preview" && csvData && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Preview
                </h2>
                <p className="text-xs text-zinc-400">
                  {fileName} &middot; {csvData.rows.length} rows
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleReset}
                  className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
                >
                  Confirm Import
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-700 dark:bg-zinc-800/50">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Processing mode:
              </span>
              <div className="flex gap-1">
                <button
                  onClick={() => setMode("fast")}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    mode === "fast"
                      ? "bg-emerald-600 text-white"
                      : "bg-white text-zinc-600 hover:bg-zinc-100 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
                  }`}
                >
                  Fast
                </button>
                <button
                  onClick={() => setMode("batch")}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    mode === "batch"
                      ? "bg-emerald-600 text-white"
                      : "bg-white text-zinc-600 hover:bg-zinc-100 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
                  }`}
                >
                  Batch
                </button>
              </div>
              <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                {mode === "fast" ? "Real-time results via chat completions" : "50% cheaper, completes within 24h"}
              </span>
            </div>

            <DataTable
              headers={csvData.headers}
              rows={csvData.rows}
            />
          </section>
        )}

        {step === "processing" && (
          <section className="flex flex-col items-center justify-center py-16">
            <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-emerald-600" />
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {progress?.phase === "uploading" && "Uploading batch to OpenAI..."}
              {progress?.phase === "processing" && progress.totalRequests > 0
                ? `Processing... ${progress.completedRequests} of ${progress.totalRequests} requests`
                : progress?.phase === "processing" && "Processing batch with AI..."}
              {progress?.phase === "downloading" && "Downloading results..."}
              {(!progress || progress.phase === "done") && (
                mode === "batch" ? "Creating batch job..." : "Processing your data with AI..."
              )}
            </p>
            <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
              {mode === "fast" ? "Using chat completions (real-time)" : "Using Batch API (50% cheaper)"}
            </p>
            {progress && progress.phase === "processing" && progress.totalRequests > 0 && (
              <div className="mt-4 w-full max-w-xs">
                <div className="mb-1 flex justify-between text-xs text-zinc-400">
                  <span>{progress.completedRequests} / {progress.totalRequests} requests</span>
                  <span>{Math.round((progress.completedRequests / progress.totalRequests) * 100)}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300 ease-out"
                    style={{ width: `${(progress.completedRequests / progress.totalRequests) * 100}%` }}
                  />
                </div>
              </div>
            )}
            {progress && progress.phase === "uploading" && (
              <div className="mt-4 w-full max-w-xs">
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                  <div className="h-full w-1/3 animate-pulse rounded-full bg-emerald-600" />
                </div>
              </div>
            )}
          </section>
        )}

        {step === "results" && data && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Results
              </h2>
              <button
                onClick={handleReset}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Import another
              </button>
            </div>

            <div className="flex gap-4">
              <div className="flex-1 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-800 dark:bg-emerald-950">
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {data.summary.processed}
                </p>
                <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70">
                  Processed
                </p>
              </div>
              <div className="flex-1 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800 dark:bg-amber-950">
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {data.summary.skipped}
                </p>
                <p className="text-xs text-amber-600/70 dark:text-amber-400/70">
                  Skipped
                </p>
              </div>
              <div className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-700 dark:bg-zinc-800/50">
                <p className="text-2xl font-bold text-zinc-600 dark:text-zinc-400">
                  {data.summary.processing_time_ms}ms
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-500">
                  Processing time
                </p>
              </div>
            </div>

            {data.processed.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Processed Records
                </h3>
                <DataTable
                  headers={Object.keys(data.processed[0])}
                  rows={data.processed.map((r) => Object.values(r))}
                />
              </div>
            )}

            {data.skipped.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Skipped Records
                </h3>
                <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-zinc-50 dark:bg-zinc-800/90">
                        <th className="px-3 py-2 font-medium text-zinc-500 dark:text-zinc-400">
                          Row
                        </th>
                        <th className="px-3 py-2 font-medium text-zinc-500 dark:text-zinc-400">
                          Reason
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.skipped.map((s, i) => (
                        <tr
                          key={i}
                          className="border-t border-zinc-100 dark:border-zinc-800"
                        >
                          <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300">
                            {s.row}
                          </td>
                          <td className="px-3 py-2 text-zinc-500 dark:text-zinc-400">
                            {s.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}
