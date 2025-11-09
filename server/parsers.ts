import Papa from "papaparse";
import * as OfxExtractor from "ofx-data-extractor";
import { PDFParse } from "pdf-parse";
import crypto from "crypto";
import { ImportFormat } from "@shared/schema";

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: string;
  category?: string;
  checksum: string;
  rawRow: Record<string, any>;
}

export interface ParseResult {
  success: boolean;
  transactions: ParsedTransaction[];
  headers?: string[];
  error?: string;
}

export function generateChecksum(data: {
  date: string;
  description: string;
  amount: string;
  accountId: number;
}): string {
  let sanitizedAmount = data.amount.trim();
  
  const isNegative = sanitizedAmount.match(/^\(.*\)$/);
  if (isNegative) {
    sanitizedAmount = "-" + sanitizedAmount.replace(/[()]/g, "");
  }
  
  sanitizedAmount = sanitizedAmount.replace(/[$,]/g, "");
  
  const normalizedData = {
    date: data.date,
    description: data.description.trim().toLowerCase(),
    amount: parseFloat(sanitizedAmount).toFixed(2),
    accountId: data.accountId,
  };
  const hash = crypto.createHash("sha256");
  hash.update(JSON.stringify(normalizedData));
  return hash.digest("hex");
}

export async function parseCSV(
  buffer: Buffer,
  mapping?: Record<string, string>
): Promise<ParseResult> {
  try {
    const text = buffer.toString("utf-8");
    const parseResult = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().toLowerCase(),
    });

    if (parseResult.errors.length > 0) {
      return {
        success: false,
        transactions: [],
        error: `CSV parsing errors: ${parseResult.errors.map((e) => e.message).join(", ")}`,
      };
    }

    const headers = parseResult.meta.fields || [];
    const transactions: ParsedTransaction[] = [];

    for (const row of parseResult.data as Record<string, any>[]) {
      if (!row || Object.keys(row).length === 0) continue;

      const dateField = mapping?.date || "date";
      const descField = mapping?.description || "description";
      const amountField = mapping?.amount || "amount";
      const categoryField = mapping?.category || "category";

      const date = row[dateField];
      const description = row[descField];
      const amount = row[amountField];

      if (!date || !description || !amount) {
        continue;
      }

      const checksum = generateChecksum({
        date: date.toString(),
        description: description.toString(),
        amount: amount.toString(),
        accountId: 0,
      });

      transactions.push({
        date: date.toString(),
        description: description.toString(),
        amount: amount.toString(),
        category: row[categoryField]?.toString(),
        checksum,
        rawRow: row,
      });
    }

    return {
      success: true,
      transactions,
      headers,
    };
  } catch (error) {
    return {
      success: false,
      transactions: [],
      error: `CSV parsing error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export async function parseOFXFile(buffer: Buffer): Promise<ParseResult> {
  try {
    const Ofx = (OfxExtractor as any).Ofx || (OfxExtractor as any).default;
    const ofx = await Ofx.fromBuffer(buffer);
    const bankTransfers = ofx.getBankTransferList();
    const creditCardTransfers = ofx.getCreditCardTransferList();

    const allTransfers = [...bankTransfers, ...creditCardTransfers];

    if (allTransfers.length === 0) {
      return {
        success: true,
        transactions: [],
      };
    }

    const transactions: ParsedTransaction[] = [];

    for (const txn of allTransfers) {
      if (!txn.datePosted || !txn.amount || (!txn.name && !txn.memo)) {
        continue;
      }

      const date = txn.datePosted;
      const amount = txn.amount.toString();
      const description = txn.name || txn.memo || "Unknown";
      const category = txn.memo || undefined;

      const checksum = generateChecksum({
        date,
        description,
        amount,
        accountId: 0,
      });

      transactions.push({
        date,
        description,
        amount,
        category,
        checksum,
        rawRow: {
          fitid: txn.fitId,
          type: txn.type,
          datePosted: txn.datePosted,
          amount: txn.amount,
          name: txn.name,
          memo: txn.memo,
        },
      });
    }

    return {
      success: true,
      transactions,
    };
  } catch (error) {
    return {
      success: false,
      transactions: [],
      error: `OFX parsing error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

export async function parsePDF(buffer: Buffer): Promise<ParseResult> {
  let parser: PDFParse | null = null;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const text = result.text;

    const transactions: ParsedTransaction[] = [];
    
    const datePattern = /(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s+(.+?)\s+([-+]?\$?[\d,]+\.\d{2}|\(\$?[\d,]+\.\d{2}\))/;
    const lines = text.split("\n");

    for (const line of lines) {
      datePattern.lastIndex = 0;
      const match = datePattern.exec(line);
      if (match) {
        const [, dateStr, description, amountStr] = match;
        
        const date = normalizeDateString(dateStr);
        const amount = amountStr.replace(/[$,]/g, "");

        const checksum = generateChecksum({
          date,
          description: description.trim(),
          amount,
          accountId: 0,
        });

        transactions.push({
          date,
          description: description.trim(),
          amount,
          checksum,
          rawRow: {
            originalLine: line,
            dateStr,
            amountStr,
          },
        });
      }
    }

    if (transactions.length === 0) {
      return {
        success: false,
        transactions: [],
        error: "No transactions found in PDF. Pattern matching may not support this statement format.",
      };
    }

    return {
      success: true,
      transactions,
    };
  } catch (error) {
    return {
      success: false,
      transactions: [],
      error: `PDF parsing error: ${error instanceof Error ? error.message : String(error)}`,
    };
  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
}

function normalizeDateString(dateStr: string): string {
  const parts = dateStr.split("/");
  if (parts.length === 2) {
    const currentYear = new Date().getFullYear();
    parts.push(currentYear.toString());
  }
  
  const [month, day, year] = parts;
  const fullYear = year.length === 2 ? `20${year}` : year;
  const paddedMonth = month.padStart(2, "0");
  const paddedDay = day.padStart(2, "0");
  
  return `${fullYear}-${paddedMonth}-${paddedDay}`;
}

export async function parseFile(
  buffer: Buffer,
  format: ImportFormat,
  mapping?: Record<string, string>
): Promise<ParseResult> {
  switch (format) {
    case "csv":
      return parseCSV(buffer, mapping);
    case "ofx":
      return parseOFXFile(buffer);
    case "pdf":
      return parsePDF(buffer);
    default:
      return {
        success: false,
        transactions: [],
        error: `Unsupported format: ${format}`,
      };
  }
}
