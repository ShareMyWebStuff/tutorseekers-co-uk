import type { ReactNode } from "react";

import { EmptyState } from "@/components/member/profile/empty-state";

type SimpleTableProps = {
  headers: string[];
  rows: ReactNode[][];
  emptyMessage: string;
};

export function SimpleTable({ headers, rows, emptyMessage }: SimpleTableProps) {
  if (rows.length === 0) {
    return <EmptyState message={emptyMessage} />;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[#d4dce4]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead className="bg-[#eef4fa] text-left text-[#1c4966]">
            <tr>
              {headers.map((header) => (
                <th key={header} className="px-4 py-3 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="bg-white">
            {rows.map((row, rowIndex) => (
              <tr key={`row-${rowIndex}`} className="border-t border-[#e5edf5]">
                {row.map((cell, cellIndex) => (
                  <td key={`row-${rowIndex}-cell-${cellIndex}`} className="px-4 py-3 text-[#1c4966]">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
