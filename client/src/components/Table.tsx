// Copied from src/components/Table.tsx (refactored path imports)
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
// import { saveAs } from "file-saver";
import { getRows, addRow, updateRow } from "@/lib/sheetsApi";
import AddRowDialog from "./AddRowDialog";
import { DateFilter } from "./DateFilter";
import { Analytics } from "./Analytics";

type RowData = Record<string, string> & { __rowNumber?: number };

const DataTable: React.FC = () => {
  const [data, setData] = useState<RowData[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 20, // 20 rows per page
  });
  const [searchInput, setSearchInput] = useState("");
  const [dateRange, setDateRange] = useState<
    { from: Date | undefined; to: Date | undefined } | undefined
  >();

  useEffect(() => {
    (async () => {
      try {
        const res = await getRows();
        setData(res.rows as RowData[]);
        setHeaders(res.headers ?? []);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  // Filter data by date range if specified
  const filteredDataByDate = useMemo(() => {
    if (!dateRange?.from) return data;

    return data.filter((row) => {
      // Look for date columns (common patterns: created_date, date, timestamp, etc.)
      const dateColumns = headers.filter(
        (header) =>
          header.toLowerCase().includes("date") ||
          header.toLowerCase().includes("time") ||
          header.toLowerCase().includes("created") ||
          header.toLowerCase().includes("updated")
      );

      if (dateColumns.length === 0) return true; // No date columns found, include all

      // Check if any date column falls within the range
      return dateColumns.some((dateCol) => {
        const cellValue = row[dateCol];
        if (!cellValue) return false;

        // Try to parse the date (handle various formats)
        const rowDate = new Date(cellValue);
        if (isNaN(rowDate.getTime())) return false; // Invalid date

        // Check if date is within range
        if (dateRange.from && rowDate < dateRange.from) return false;
        if (dateRange.to && rowDate > dateRange.to) return false;

        return true;
      });
    });
  }, [data, headers, dateRange]);

  const columns = useMemo<ColumnDef<RowData>[]>(() => {
    const keys = (
      headers.length > 0 ? headers : Object.keys(filteredDataByDate[0] ?? {})
    ).filter((k) => k !== "__rowNumber");

    if (keys.length === 0) return [];

    return keys.map((key) => ({
      accessorKey: key,
      header: key,
      cell: (info) => info.getValue(),
    }));
  }, [filteredDataByDate, headers]);

  const table = useReactTable({
    data: filteredDataByDate,
    columns,
    state: {
      globalFilter,
      sorting,
      pagination,
    },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(), // enables pagination logic
  });

  return (
    <div className="px-8 py-3 w-full overflow-x-auto">
      <div className="flex mb-4 mt-4 justify-between items-center flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Input
            placeholder="Search across all columns..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setGlobalFilter(searchInput);
              }
            }}
            className="w-64"
          />
          <Button
            onClick={() => setGlobalFilter(searchInput)}
            className="bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer"
          >
            Search
          </Button>
          <Button
            onClick={() => {
              setGlobalFilter("");
              setSearchInput("");
            }}
            className="bg-red-600 text-white hover:bg-red-700 cursor-pointer"
          >
            Clear
          </Button>
          <DateFilter
            onDateRangeChange={setDateRange}
            selectedRange={dateRange}
          />
        </div>
        <div className="flex items-center gap-2">
          <Analytics data={filteredDataByDate} headers={headers} />
          <AddRowDialog
            fields={
              headers.length > 0
                ? headers
                : Object.keys(data[0] || {}).filter((k) => k !== "__rowNumber")
            }
            onSuccess={async () => {
              const res = await getRows();
              setData(res.rows as RowData[]);
              setHeaders(res.headers ?? []);
            }}
            nextSlNo={filteredDataByDate.length + 1}
          />
          <Button
            onClick={() => {
              const filteredRows = table.getFilteredRowModel().rows;

              if (filteredRows.length === 0) return;

              const exportData = filteredRows.map((row) => {
                const rowObj: Record<string, string> = {};
                row.getVisibleCells().forEach((cell) => {
                  const header = cell.column.columnDef.header as string;
                  const value = cell.getValue() as string;
                  rowObj[header] = value;
                });
                return rowObj;
              });

              const worksheet = XLSX.utils.json_to_sheet(exportData);
              const workbook = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(
                workbook,
                worksheet,
                "Filtered Data"
              );

              const excelBuffer = XLSX.write(workbook, {
                bookType: "xlsx",
                type: "array",
              });
              const dataBlob = new Blob([excelBuffer], {
                type: "application/octet-stream",
              });
              saveAs(dataBlob, "filtered_table.xlsx");
            }}
            className="bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            Export
          </Button>
          <Button
            onClick={async () => {
              const filteredRows = table.getFilteredRowModel().rows;
              if (filteredRows.length === 0) return;

              const headers = filteredRows[0]
                .getVisibleCells()
                .map((c) => c.column.columnDef.header as string);
              const body = filteredRows.map((row) =>
                row.getVisibleCells().map((cell) => String(cell.getValue()))
              );

              // Try multiple strategies to load jsPDF and autotable so dev server state (install/restart) doesn't break the UI.
              async function loadPdfLibs() {
                const tryImport = async (name: string) => {
                  try {
                    // @ts-ignore
                    return await import(/* @vite-ignore */ name);
                  } catch (err) {
                    return null;
                  }
                };

                let jspdfModule: any = null;
                let autoTableModule: any = null;
                let source: string | null = null;

                // 1) try normal package import
                jspdfModule = await tryImport("jspdf");
                autoTableModule = await tryImport("jspdf-autotable");
                if (jspdfModule) source = "package:jspdf";

                // 2) try direct node_modules paths (works without Vite resolving package.json)
                if (!jspdfModule) {
                  jspdfModule = await tryImport(
                    "/node_modules/jspdf/dist/jspdf.umd.min.js"
                  );
                  if (jspdfModule) source = "node_modules:jspdf";
                }
                if (!autoTableModule) {
                  autoTableModule = await tryImport(
                    "/node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.js"
                  );
                  if (autoTableModule && !source)
                    source = "node_modules:jspdf-autotable";
                }

                // 3) CDN UMD/script-tag fallback (useful if dev server can't serve node_modules)
                const loadScript = (src: string) =>
                  new Promise<void>((resolve, reject) => {
                    // avoid adding duplicate script tags
                    if (document.querySelector(`script[src="${src}"]`)) {
                      return resolve();
                    }
                    const s = document.createElement("script");
                    s.src = src;
                    s.async = true;
                    s.onload = () => resolve();
                    s.onerror = () =>
                      reject(new Error(`Failed to load script: ${src}`));
                    document.head.appendChild(s);
                  });

                if (!jspdfModule) {
                  try {
                    await loadScript(
                      "https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"
                    );
                    const w = window as any;
                    if (w.jspdf && w.jspdf.jsPDF) {
                      jspdfModule = { jsPDF: w.jspdf.jsPDF };
                      source = "cdn:jspdf";
                    } else if (w.jsPDF) {
                      jspdfModule = { jsPDF: w.jsPDF };
                      source = "cdn:jsPDF-global";
                    }
                  } catch (e) {
                    // ignore - we'll handle missing below
                  }
                }

                if (!autoTableModule) {
                  try {
                    await loadScript(
                      "https://cdn.jsdelivr.net/npm/jspdf-autotable@3.5.28/dist/jspdf.plugin.autotable.js"
                    );
                    // plugin attaches to jsPDF prototype (doc.autoTable)
                    autoTableModule =
                      (window as any).jspdfAutotable ||
                      (window as any).autotable ||
                      null;
                    if (autoTableModule && !source) source = "cdn:autotable";
                  } catch (e) {
                    // ignore
                  }
                }

                // Normalize jsPDF to a constructor function across module shapes
                let jsPDFCtor: any = null;
                // module default e.g., import('jspdf') -> { default: jsPDF }
                if (jspdfModule) {
                  if (typeof jspdfModule === "function") {
                    jsPDFCtor = jspdfModule;
                  } else if (typeof jspdfModule.default === "function") {
                    jsPDFCtor = jspdfModule.default;
                  } else if (
                    jspdfModule.jsPDF &&
                    typeof jspdfModule.jsPDF === "function"
                  ) {
                    jsPDFCtor = jspdfModule.jsPDF;
                  } else if (typeof jspdfModule.default?.jsPDF === "function") {
                    jsPDFCtor = jspdfModule.default.jsPDF;
                  }
                }

                // globals exposed by UMD scripts
                const w = window as any;
                if (!jsPDFCtor) {
                  if (typeof w.jsPDF === "function") jsPDFCtor = w.jsPDF;
                  else if (w.jspdf && typeof w.jspdf.jsPDF === "function")
                    jsPDFCtor = w.jspdf.jsPDF;
                }

                const autoTable =
                  (autoTableModule &&
                    (autoTableModule.default || autoTableModule)) ||
                  null;

                // diagnostics for debugging
                console.debug("loadPdfLibs diagnostics", {
                  source,
                  hasJsPDFCtor: !!jsPDFCtor,
                  hasAutoTableExport: !!autoTable,
                  hasDocAutoTable:
                    typeof (jsPDFCtor
                      ? new jsPDFCtor().autoTable
                      : w?.jsPDF?.prototype?.autoTable) === "function",
                });

                return { jsPDF: jsPDFCtor, autoTable, source };
              }

              try {
                const { jsPDF, autoTable, source } = await loadPdfLibs();
                const doc = new jsPDF({ orientation: "landscape" });

                console.info("PDF loader source:", source);

                // autotable can be either:
                // 1) a function export (autoTable(doc, opts))
                // 2) attached to the doc as doc.autoTable(opts) by the UMD plugin
                if (typeof autoTable === "function") {
                  // @ts-ignore - call autotable function
                  autoTable(doc, { head: [headers], body });
                } else if (typeof (doc as any).autoTable === "function") {
                  // @ts-ignore - call autotable attached to doc
                  (doc as any).autoTable({ head: [headers], body });
                } else {
                  // Final attempt: if jsPDF prototype was augmented by the plugin, try constructing
                  // a fresh doc and calling autoTable if present on prototype
                  const protoAuto = (window as any).jsPDF?.prototype?.autoTable;
                  if (typeof protoAuto === "function") {
                    // @ts-ignore
                    (doc as any).autoTable({ head: [headers], body });
                  } else {
                    throw new Error(
                      "autotable not available after loading (no exported function and doc.autoTable missing)"
                    );
                  }
                }

                doc.save("filtered_table.pdf");
              } catch (err) {
                console.error(
                  "PDF export failed (missing deps or unable to load):",
                  err
                );
                alert(
                  "PDF export failed. Ensure you installed the packages and restart the dev server:\n1) cd client && npm install jspdf jspdf-autotable\n2) restart the dev server (npm run dev)."
                );
              }
            }}
            className="bg-gray-700 text-white hover:bg-gray-800 cursor-pointer ml-2"
          >
            Export PDF
          </Button>
        </div>
      </div>

      <div className="shadow-2xl rounded-lg overflow-hidden border border-gray-200">
        <Table className="w-full">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className="cursor-pointer bg-emerald-400 whitespace-break-spaces"
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                    {header.column.getIsSorted() === "asc"
                      ? " 🔼"
                      : header.column.getIsSorted() === "desc"
                      ? " 🔽"
                      : ""}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className="whitespace-normal align-top text-xs"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
                <TableCell className="text-xs">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const original = row.original as RowData;
                      const keys = Object.keys(original).filter(
                        (k) => k !== "__rowNumber"
                      );
                      const updated: Record<string, string> = {};
                      for (const k of keys) {
                        // eslint-disable-next-line no-alert
                        const v =
                          window.prompt(
                            `Edit ${k}`,
                            String((original as any)[k] ?? "")
                          ) ?? "";
                        updated[k] = v;
                      }
                      const rn = original.__rowNumber;
                      if (rn) {
                        await updateRow(rn, updated);
                        const res = await getRows();
                        setData(res.rows as RowData[]);
                        setHeaders(res.headers ?? []);
                      }
                    }}
                  >
                    Edit
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      <div className="flex justify-between items-center mt-4 px-2">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            First
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            Last
          </Button>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-700">
            Showing{" "}
            <span className="font-semibold">
              {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length
              )}
            </span>{" "}
            of{" "}
            <span className="font-semibold">
              {table.getFilteredRowModel().rows.length}
            </span>{" "}
            results
          </div>
          <div className="text-sm font-medium text-emerald-600">
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {table.getPageCount()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
