import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { simulateForecast, transferRecommendations } from "./forecast";
import { parseFile, generateChecksum } from "./parsers";
import { insertAccountSchema, insertIncomeRuleSchema, insertBillSchema, insertGoalSchema, insertTransactionSchema, importFormats, type ImportFormat } from "@shared/schema";
import { z } from "zod";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // ===== Accounts =====
  app.get("/api/accounts", async (_req, res) => {
    try {
      const accounts = await storage.getAccounts();
      res.json(accounts);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      res.status(500).json({ error: "Failed to fetch accounts" });
    }
  });

  app.post("/api/accounts", async (req, res) => {
    try {
      const validated = insertAccountSchema.parse(req.body);
      const account = await storage.createAccount(validated);
      res.status(201).json(account);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid account data" });
    }
  });

  app.get("/api/accounts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const account = await storage.getAccount(id);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      res.json(account);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch account" });
    }
  });

  app.patch("/api/accounts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertAccountSchema.partial().parse(req.body);
      const account = await storage.updateAccount(id, validated);
      if (!account) {
        return res.status(404).json({ error: "Account not found" });
      }
      res.json(account);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid account data" });
    }
  });

  app.delete("/api/accounts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteAccount(id);
      if (!deleted) {
        return res.status(404).json({ error: "Account not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  // ===== Income Rules =====
  app.get("/api/income-rules", async (_req, res) => {
    try {
      const rules = await storage.getIncomeRules();
      res.json(rules);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch income rules" });
    }
  });

  app.post("/api/income-rules", async (req, res) => {
    try {
      const validated = insertIncomeRuleSchema.parse(req.body);
      const rule = await storage.createIncomeRule(validated);
      res.status(201).json(rule);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid income rule data" });
    }
  });

  app.patch("/api/income-rules/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertIncomeRuleSchema.partial().parse(req.body);
      const rule = await storage.updateIncomeRule(id, validated);
      if (!rule) {
        return res.status(404).json({ error: "Income rule not found" });
      }
      res.json(rule);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid income rule data" });
    }
  });

  app.delete("/api/income-rules/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteIncomeRule(id);
      if (!deleted) {
        return res.status(404).json({ error: "Income rule not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete income rule" });
    }
  });

  // ===== Bills =====
  app.get("/api/bills", async (_req, res) => {
    try {
      const bills = await storage.getBills();
      res.json(bills);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bills" });
    }
  });

  app.post("/api/bills", async (req, res) => {
    try {
      const validated = insertBillSchema.parse(req.body);
      const bill = await storage.createBill(validated);
      res.status(201).json(bill);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid bill data" });
    }
  });

  app.patch("/api/bills/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertBillSchema.partial().parse(req.body);
      const bill = await storage.updateBill(id, validated);
      if (!bill) {
        return res.status(404).json({ error: "Bill not found" });
      }
      res.json(bill);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid bill data" });
    }
  });

  app.delete("/api/bills/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteBill(id);
      if (!deleted) {
        return res.status(404).json({ error: "Bill not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete bill" });
    }
  });

  // ===== Goals =====
  app.get("/api/goals", async (_req, res) => {
    try {
      const goals = await storage.getGoals();
      res.json(goals);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch goals" });
    }
  });

  app.post("/api/goals", async (req, res) => {
    try {
      const validated = insertGoalSchema.parse(req.body);
      const goal = await storage.createGoal(validated);
      res.status(201).json(goal);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid goal data" });
    }
  });

  app.patch("/api/goals/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertGoalSchema.partial().parse(req.body);
      const goal = await storage.updateGoal(id, validated);
      if (!goal) {
        return res.status(404).json({ error: "Goal not found" });
      }
      res.json(goal);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid goal data" });
    }
  });

  app.delete("/api/goals/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteGoal(id);
      if (!deleted) {
        return res.status(404).json({ error: "Goal not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete goal" });
    }
  });

  // ===== Transactions =====
  app.get("/api/transactions", async (req, res) => {
    try {
      // Parse filter parameters from query string
      const filters: any = {};

      if (req.query.accountIds) {
        const accountIds = Array.isArray(req.query.accountIds) 
          ? req.query.accountIds 
          : [req.query.accountIds];
        filters.accountIds = accountIds.map(id => parseInt(id as string));
      }

      if (req.query.dateFrom) {
        filters.dateFrom = req.query.dateFrom as string;
      }

      if (req.query.dateTo) {
        filters.dateTo = req.query.dateTo as string;
      }

      if (req.query.types) {
        filters.types = Array.isArray(req.query.types) 
          ? req.query.types 
          : [req.query.types];
      }

      if (req.query.statuses) {
        filters.statuses = Array.isArray(req.query.statuses) 
          ? req.query.statuses 
          : [req.query.statuses];
      }

      if (req.query.amountMin) {
        filters.amountMin = parseFloat(req.query.amountMin as string);
      }

      if (req.query.amountMax) {
        filters.amountMax = parseFloat(req.query.amountMax as string);
      }

      if (req.query.search) {
        filters.search = req.query.search as string;
      }

      if (req.query.page) {
        filters.page = parseInt(req.query.page as string);
      }

      if (req.query.limit) {
        filters.limit = parseInt(req.query.limit as string);
      }

      const result = await storage.getTransactions(filters);
      res.json(result);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ error: "Failed to fetch transactions" });
    }
  });

  app.get("/api/transactions/summary", async (req, res) => {
    try {
      // Parse filter parameters (same as above, excluding page/limit)
      const filters: any = {};

      if (req.query.accountIds) {
        const accountIds = Array.isArray(req.query.accountIds) 
          ? req.query.accountIds 
          : [req.query.accountIds];
        filters.accountIds = accountIds.map(id => parseInt(id as string));
      }

      if (req.query.dateFrom) {
        filters.dateFrom = req.query.dateFrom as string;
      }

      if (req.query.dateTo) {
        filters.dateTo = req.query.dateTo as string;
      }

      if (req.query.types) {
        filters.types = Array.isArray(req.query.types) 
          ? req.query.types 
          : [req.query.types];
      }

      if (req.query.statuses) {
        filters.statuses = Array.isArray(req.query.statuses) 
          ? req.query.statuses 
          : [req.query.statuses];
      }

      if (req.query.amountMin) {
        filters.amountMin = parseFloat(req.query.amountMin as string);
      }

      if (req.query.amountMax) {
        filters.amountMax = parseFloat(req.query.amountMax as string);
      }

      if (req.query.search) {
        filters.search = req.query.search as string;
      }

      const summary = await storage.getTransactionSummary(filters);
      res.json(summary);
    } catch (error) {
      console.error("Error fetching transaction summary:", error);
      res.status(500).json({ error: "Failed to fetch transaction summary" });
    }
  });

  app.post("/api/transactions", async (req, res) => {
    try {
      const validated = insertTransactionSchema.parse(req.body);
      const transaction = await storage.createTransaction(validated);
      res.status(201).json(transaction);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid transaction data" });
    }
  });

  app.patch("/api/transactions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      // For partial updates, we allow any subset of fields without full validation
      const transaction = await storage.updateTransaction(id, req.body);
      if (!transaction) {
        return res.status(404).json({ error: "Transaction not found" });
      }
      res.json(transaction);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid transaction data" });
    }
  });

  app.delete("/api/transactions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteTransaction(id);
      if (!deleted) {
        return res.status(404).json({ error: "Transaction not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete transaction" });
    }
  });

  // ===== Import Preview =====
  app.post("/api/import/preview", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const accountId = parseInt(req.body.accountId);
      if (!accountId || isNaN(accountId)) {
        return res.status(400).json({ error: "Valid accountId is required" });
      }

      const fileExtension = req.file.originalname.split('.').pop()?.toLowerCase();
      let format: ImportFormat;
      
      if (fileExtension === 'csv') {
        format = 'csv';
      } else if (fileExtension === 'ofx') {
        format = 'ofx';
      } else if (fileExtension === 'pdf') {
        format = 'pdf';
      } else {
        return res.status(400).json({ error: "Unsupported file type. Please upload CSV, OFX, or PDF file." });
      }

      let mapping: Record<string, string> | undefined;
      if (req.body.mapping) {
        try {
          mapping = JSON.parse(req.body.mapping);
        } catch {
          return res.status(400).json({ error: "Invalid mapping JSON" });
        }
      }

      console.log(`[IMPORT] Parsing file: ${req.file.originalname}, format: ${format}, size: ${req.file.buffer.length} bytes`);
      const parseResult = await parseFile(req.file.buffer, format, mapping);
      console.log(`[IMPORT] Parse result: success=${parseResult.success}, transactions=${parseResult.transactions?.length || 0}`);

      if (!parseResult.success) {
        console.error(`[IMPORT] Parse error: ${parseResult.error}`);
        return res.status(400).json({ 
          error: parseResult.error || "Failed to parse file",
          success: false
        });
      }

      if (parseResult.transactions.length === 0) {
        console.warn(`[IMPORT] Warning: Parser returned 0 transactions`);
      }

      const transactionsWithAccount = parseResult.transactions.map(txn => {
        const accountBoundChecksum = generateChecksum({
          date: txn.date,
          description: txn.description,
          amount: txn.amount,
          accountId
        });
        
        return {
          date: txn.date,
          description: txn.description,
          amount: txn.amount,
          category: txn.category,
          checksum: accountBoundChecksum,
          rawRow: txn.rawRow
        };
      });

      res.json({
        success: true,
        transactions: transactionsWithAccount,
        headers: parseResult.headers,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        totalRows: transactionsWithAccount.length,
      });
    } catch (error: any) {
      console.error("Import preview error:", error);
      res.status(500).json({ 
        error: error.message || "Failed to preview import",
        success: false
      });
    }
  });

  // ===== Import Commit =====
  app.post("/api/import/commit", async (req, res) => {
    try {
      const commitSchema = z.object({
        accountId: z.number().int().positive(),
        fileName: z.string().min(1),
        format: z.enum(importFormats),
        sourceInstitution: z.string().optional().nullable(),
        transactions: z.array(z.object({
          date: z.string(),
          description: z.string(),
          amount: z.string(),
          category: z.string().optional().nullable(),
          checksum: z.string(),
          rawRow: z.any(),
        })),
      });

      const validatedData = commitSchema.parse(req.body);
      const { accountId, fileName, format, sourceInstitution, transactions: txnsToImport } = validatedData;

      const session = await storage.createImportSession({
        accountId,
        fileName,
        format,
        sourceInstitution,
        status: "processing",
        totalRows: txnsToImport.length,
      });

      let importedCount = 0;
      let duplicateCount = 0;
      let errorCount = 0;

      for (const txn of txnsToImport) {
        try {
          const amountNum = parseFloat(txn.amount);
          
          if (isNaN(amountNum) || !isFinite(amountNum)) {
            await storage.createImportSessionItem({
              sessionId: session.id,
              transactionId: null,
              outcome: "error",
              rowData: JSON.stringify(txn.rawRow || txn),
              errorMessage: `Invalid amount: ${txn.amount}`,
            });
            errorCount++;
            continue;
          }

          const existingTxn = await storage.findTransactionByChecksum(accountId, txn.checksum);
          
          if (existingTxn) {
            await storage.createImportSessionItem({
              sessionId: session.id,
              transactionId: existingTxn.id,
              outcome: "duplicate",
              rowData: JSON.stringify(txn.rawRow || txn),
              errorMessage: null,
            });
            duplicateCount++;
            continue;
          }
          const transactionData = {
            accountId,
            toAccountId: null,
            date: txn.date,
            amount: Math.abs(amountNum).toFixed(2),
            description: txn.description,
            category: txn.category || null,
            type: amountNum < 0 ? "expense" as const : "income" as const,
            status: "posted" as const,
            notes: null,
            externalId: null,
            source: "import" as const,
            checksum: txn.checksum,
            importSessionId: session.id,
          };

          const createdTxn = await storage.createTransaction(transactionData);
          
          await storage.createImportSessionItem({
            sessionId: session.id,
            transactionId: createdTxn.id,
            outcome: "imported",
            rowData: JSON.stringify(txn.rawRow || txn),
            errorMessage: null,
          });
          importedCount++;
        } catch (error: any) {
          console.error("Error importing transaction:", error);
          await storage.createImportSessionItem({
            sessionId: session.id,
            transactionId: null,
            outcome: "error",
            rowData: JSON.stringify(txn.rawRow || txn),
            errorMessage: error.message || "Unknown error",
          });
          errorCount++;
        }
      }

      await storage.updateImportSession(session.id, {
        status: "completed",
        importedRows: importedCount,
        skippedRows: duplicateCount,
        errorRows: errorCount,
        summary: JSON.stringify({
          imported: importedCount,
          duplicates: duplicateCount,
          errors: errorCount,
        }),
      });

      res.json({
        success: true,
        sessionId: session.id,
        summary: {
          totalRows: txnsToImport.length,
          imported: importedCount,
          duplicates: duplicateCount,
          errors: errorCount,
        },
      });
    } catch (error: any) {
      console.error("Import commit error:", error);
      res.status(500).json({ 
        error: error.message || "Failed to commit import",
        success: false
      });
    }
  });

  // ===== Forecast =====
  app.post("/api/forecast", async (req, res) => {
    try {
      const days = parseInt(req.body.days) || 90;
      const accountsWithComputed = await storage.getAccounts();
      const incomeRules = await storage.getIncomeRules();
      const bills = await storage.getBills();

      // Map accounts to use computedBalance as the starting balance
      const accounts = accountsWithComputed.map(acc => ({
        ...acc,
        balance: acc.computedBalance
      }));

      const forecast = simulateForecast(accounts, incomeRules, bills, days);
      res.json(forecast);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to generate forecast" });
    }
  });

  // ===== Transfer Recommendations =====
  app.post("/api/transfer-recommendations", async (req, res) => {
    try {
      const days = parseInt(req.body.days) || 30;
      const accountsWithComputed = await storage.getAccounts();
      const incomeRules = await storage.getIncomeRules();
      const bills = await storage.getBills();

      // Map accounts to use computedBalance as the starting balance
      const accounts = accountsWithComputed.map(acc => ({
        ...acc,
        balance: acc.computedBalance
      }));

      const recommendations = transferRecommendations(accounts, incomeRules, bills, days);
      res.json({ recommendations });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to generate recommendations" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
