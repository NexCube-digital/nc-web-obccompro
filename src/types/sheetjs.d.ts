interface SheetJSWorksheet {
  [key: string]: unknown;
  "!cols"?: { wch: number }[];
  "!autofilter"?: { ref: string };
}

interface SheetJSApi {
  utils: {
    book_new(): Record<string, unknown>;
    aoa_to_sheet(rows: (string | number)[][]): SheetJSWorksheet;
    book_append_sheet(workbook: Record<string, unknown>, sheet: SheetJSWorksheet, name: string): void;
    encode_col(column: number): string;
  };
  writeFile(workbook: Record<string, unknown>, filename: string): void;
}

interface Window {
  XLSX?: SheetJSApi;
}
