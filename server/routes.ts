import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { simulateForecast, transferRecommendations } from "./forecast";
import { parseFile, generateChecksum } from "./parsers";
import { insertAccountSchema, insertIncomeRuleSchema, insertBillSchema, insertGoalSchema, insertTransactionSchema, importFormats, type ImportFormat } from "@shared/schema";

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
      const accountId = req.query.accountId ? parseInt(req.query.accountId as string) : undefined;
      const transactions = await storage.getTransactions(accountId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch transactions" });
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
      const validated = insertTransactionSchema.partial().parse(req.body);
      const transaction = await storage.updateTransaction(id, validated);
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

      const format = req.body.format as ImportFormat;
      if (!format || !importFormats.includes(format)) {
        return res.status(400).json({ error: "Valid format (csv, ofx, pdf) is required" });
      }

      let mapping: Record<string, string> | undefined;
      if (req.body.mapping) {
        try {
          mapping = JSON.parse(req.body.mapping);
        } catch {
          return res.status(400).json({ error: "Invalid mapping JSON" });
        }
      }

      const parseResult = await parseFile(req.file.buffer, format, mapping);

      if (!parseResult.success) {
        return res.status(400).json({ 
          error: parseResult.error || "Failed to parse file",
          success: false
        });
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
