"use client";

import { useCallback, useRef, useState } from "react";
import Header from "@/app/components/Header";
import Hero from "@/app/components/Hero";
import DropZone from "@/app/components/DropZone";
import DataTable from "@/app/components/DataTable";
import { parseCsv } from "@/app/lib/csv";
import { mockUploadCsv } from "@/app/lib/api";
import type { CsvData, ApiResponse, Step } from "@/app/types";

export default function Home() {
  const [step, setStep] = useState<Step>("upload");
  const [csvData, setCsvData] = useState<CsvData | null>(null);
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string>("");
  const abortRef = useRef<AbortController | null>(null);

  const handleFile = useCallback((file: File) => {
    setError("");
    setResult(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const data = parseCsv(text);
        setCsvData(data);
        setFileName(file.name);
        setStep("preview");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to parse CSV file",
        );
      }
    };
    reader.onerror = () => setError("Failed to read file");
    reader.readAsText(file);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!csvData) return;
    setStep("processing");
    setError("");

    abortRef.current = new AbortController();
    try {
      const res = await mockUploadCsv(csvData, abortRef.current.signal);
      setResult(res);
      setStep("results");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError("Failed to process CSV. Please try again.");
      setStep("preview");
    }
  }, [csvData]);

  const handleReset = useCallback(() => {
    abortRef.current?.abort();
    setStep("upload");
    setCsvData(null);
    setResult(null);
    setFileName("");
    setError("");
  }, []);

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
              Processing your data with AI...
            </p>
          </section>
        )}

        {step === "results" && result && (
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
                  {result.data.totalImported}
                </p>
                <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70">
                  Imported
                </p>
              </div>
              <div className="flex-1 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-800 dark:bg-amber-950">
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {result.data.totalSkipped}
                </p>
                <p className="text-xs text-amber-600/70 dark:text-amber-400/70">
                  Skipped
                </p>
              </div>
            </div>

            {result.data.imported.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Imported Records
                </h3>
                <DataTable
                  headers={Object.keys(result.data.imported[0])}
                  rows={result.data.imported}
                />
              </div>
            )}

            {result.data.skipped.length > 0 && (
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
                      {result.data.skipped.map((s, i) => (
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
  );
}
