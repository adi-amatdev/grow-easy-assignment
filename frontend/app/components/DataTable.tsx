"use client"

import { useRef } from "react"
import { useVirtualizer } from "@tanstack/react-virtual"

interface DataTableProps {
  headers: string[];
  rows: (string[] | Record<string, string>)[];
  maxHeight?: string;
}

const ROW_HEIGHT = 36
const VIRTUAL_THRESHOLD = 50

export default function DataTable({
  headers,
  rows,
  maxHeight = "400px",
}: DataTableProps) {
  const parentRef = useRef<HTMLDivElement>(null)

  const useVirtual = rows.length > VIRTUAL_THRESHOLD

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
    enabled: useVirtual,
  })

  if (headers.length === 0) return null

  const getValue = (
    row: string[] | Record<string, string>,
    index: number,
    header: string,
  ): string => {
    if (Array.isArray(row)) return row[index] ?? "";
    return row[header] ?? "";
  }

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700">
      <div
        ref={parentRef}
        className="overflow-auto"
        style={{ maxHeight }}
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="sticky top-0 z-20 bg-zinc-50 dark:bg-zinc-800/90">
              <th className="sticky left-0 z-30 bg-zinc-50 px-3 py-2.5 font-medium text-zinc-500 dark:bg-zinc-800/90 dark:text-zinc-400">
                #
              </th>
              {headers.map((header) => (
                <th
                  key={header}
                  className="whitespace-nowrap px-3 py-2.5 font-medium text-zinc-500 dark:text-zinc-400"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          {useVirtual ? (
            <tbody style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative" }}>
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const row = rows[virtualRow.index]
                return (
                  <tr
                    key={virtualRow.index}
                    className="border-t border-zinc-100 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: `${virtualRow.size}px`,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <td className="sticky left-0 z-10 bg-white px-3 py-2 text-zinc-400 dark:bg-zinc-900">
                      {virtualRow.index + 1}
                    </td>
                    {headers.map((header) => (
                      <td
                        key={header}
                        className="max-w-[200px] truncate whitespace-nowrap px-3 py-2 text-zinc-700 dark:text-zinc-300"
                      >
                        {getValue(row, headers.indexOf(header), header)}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          ) : (
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={i}
                  className="border-t border-zinc-100 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                >
                  <td className="sticky left-0 z-10 bg-white px-3 py-2 text-zinc-400 dark:bg-zinc-900">
                    {i + 1}
                  </td>
                  {headers.map((header) => (
                    <td
                      key={header}
                      className="max-w-[200px] truncate whitespace-nowrap px-3 py-2 text-zinc-700 dark:text-zinc-300"
                    >
                      {getValue(row, headers.indexOf(header), header)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
}
