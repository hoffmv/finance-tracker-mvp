import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, date as pgDate, numeric, timestamp, pgEnum, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Account Types
export const accountTypes = ["checking", "savings", "credit_card", "loan", "investment"] as const;
export type AccountType = typeof accountTypes[number];

// Transaction Sources
export const transactionSources = ["manual", "import", "plaid"] as const;
export type TransactionSource = typeof transactionSources[number];
export const transactionSourceEnum = pgEnum("transaction_source", transactionSources);

// Frequency Types
export const incomeFrequencies = ["weekly", "biweekly", "semimonthly", "monthly", "quarterly", "annual"] as const;
export const billFrequencies = ["monthly", "semimonthly", "quarterly", "annual"] as const;
export type IncomeFrequency = typeof incomeFrequencies[number];
export type BillFrequency = typeof billFrequencies[number];

// Accounts Table
export const accounts = pgTable("accounts", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  type: text("type").notNull(), // AccountType
  institution: text("institution"),
  numberMasked: text("number_masked"),
  balance: real("balance").notNull().default(0),
  interestRateApr: real("interest_rate_apr").notNull().default(0),
  availableDelayDays: integer("available_delay_days").notNull().default(0),
});

export const insertAccountSchema = createInsertSchema(accounts, {
  name: z.string().min(1, "Account name is required"),
  type: z.enum(accountTypes),
  balance: z.coerce.number(),
  interestRateApr: z.coerce.number().min(0).max(100).optional(),
  availableDelayDays: z.coerce.number().int().min(0).optional(),
}).omit({ id: true });

export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type Account = typeof accounts.$inferSelect;

// Income Rules Table
export const incomeRules = pgTable("income_rules", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  accountId: integer("account_id").notNull(),
  amount: real("amount").notNull(),
  frequency: text("frequency").notNull(), // IncomeFrequency
  daySpec: text("day_spec").notNull(), // e.g. "fri", "1,15", "10"
});

export const insertIncomeRuleSchema = createInsertSchema(incomeRules, {
  accountId: z.number().int().positive(),
  amount: z.coerce.number().positive("Amount must be positive"),
  frequency: z.enum(incomeFrequencies),
  daySpec: z.string().min(1, "Day specification is required"),
}).omit({ id: true });

export type InsertIncomeRule = z.infer<typeof insertIncomeRuleSchema>;
export type IncomeRule = typeof incomeRules.$inferSelect;

// Bills Table
export const bills = pgTable("bills", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  payee: text("payee").notNull(),
  amount: real("amount").notNull(),
  frequency: text("frequency").notNull(), // BillFrequency
  daySpec: text("day_spec").notNull(), // monthly: "15"; semimonthly: "1,15"; quarterly: "15"; annual: "MM-DD"
  payFromAccountId: integer("pay_from_account_id").notNull(),
  debtAccountId: integer("debt_account_id"), // optional liability account
  apr: real("apr").notNull().default(0),
});

export const insertBillSchema = createInsertSchema(bills, {
  payee: z.string().min(1, "Payee name is required"),
  amount: z.coerce.number().positive("Amount must be positive"),
  frequency: z.enum(billFrequencies),
  daySpec: z.string().min(1, "Day specification is required"),
  payFromAccountId: z.number().int().positive(),
  debtAccountId: z.number().int().positive().optional().nullable(),
  apr: z.coerce.number().min(0).max(100).optional(),
}).omit({ id: true });

export type InsertBill = z.infer<typeof insertBillSchema>;
export type Bill = typeof bills.$inferSelect;

// Goals Table
export const goals = pgTable("goals", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  targetAmount: real("target_amount").notNull(),
  targetDate: pgDate("target_date").notNull(),
  fundingAccountId: integer("funding_account_id").notNull(),
  priority: integer("priority").notNull().default(999),
  currentAmount: real("current_amount").notNull().default(0),
});

export const insertGoalSchema = createInsertSchema(goals, {
  name: z.string().min(1, "Goal name is required"),
  targetAmount: z.coerce.number().positive("Target amount must be positive"),
  targetDate: z.string().refine((val) => !isNaN(Date.parse(val)), "Invalid date"),
  fundingAccountId: z.number().int().positive(),
  priority: z.coerce.number().int().min(1).optional(),
  currentAmount: z.coerce.number().min(0).optional(),
}).omit({ id: true });

export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;

// Import Formats - defined early for transactions to reference
export const importFormats = ["csv", "ofx", "pdf"] as const;
export type ImportFormat = typeof importFormats[number];
export const importFormatEnum = pgEnum("import_format", importFormats);

// Import Session Status
export const importStatuses = ["pending", "processing", "completed", "failed"] as const;
export type ImportStatus = typeof importStatuses[number];
export const importStatusEnum = pgEnum("import_status", importStatuses);

// Import Sessions Table - defined before transactions so it can be referenced
export const importSessions = pgTable("import_sessions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  accountId: integer("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  format: importFormatEnum("format").notNull(),
  sourceInstitution: text("source_institution"),
  status: importStatusEnum("status").default("pending").notNull(),
  totalRows: integer("total_rows").default(0),
  importedRows: integer("imported_rows").default(0),
  skippedRows: integer("skipped_rows").default(0),
  errorRows: integer("error_rows").default(0),
  summary: text("summary"), // JSON summary
  importedAt: timestamp("imported_at").notNull().defaultNow(),
});

export const insertImportSessionSchema = createInsertSchema(importSessions, {
  accountId: z.number().int().positive(),
  fileName: z.string().min(1),
  format: z.enum(importFormats),
  sourceInstitution: z.string().optional().nullable(),
  status: z.enum(importStatuses).optional(),
}).omit({ id: true, importedAt: true });

export type InsertImportSession = z.infer<typeof insertImportSessionSchema>;
export type ImportSession = typeof importSessions.$inferSelect;

// Transaction Types
export const transactionTypes = ["income", "expense", "transfer", "adjustment"] as const;
export type TransactionType = typeof transactionTypes[number];

// Transaction Status
export const transactionStatuses = ["pending", "posted", "reconciled"] as const;
export type TransactionStatus = typeof transactionStatuses[number];

// Transactions Table
export const transactions = pgTable("transactions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  accountId: integer("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  toAccountId: integer("to_account_id").references(() => accounts.id, { onDelete: "cascade" }), // For transfers
  date: pgDate("date").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  description: text("description").notNull(),
  category: text("category"),
  type: text("type").notNull(), // TransactionType
  status: text("status").notNull().default("posted"), // TransactionStatus
  notes: text("notes"),
  externalId: text("external_id"), // For Plaid/bank sync
  source: transactionSourceEnum("source").default("manual").notNull(),
  checksum: text("checksum"), // SHA-256 hash for deduplication
  importSessionId: integer("import_session_id").references(() => importSessions.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  // Unique index for deduplication: prevent duplicate transactions with same checksum
  accountChecksumIdx: uniqueIndex("transactions_account_checksum_idx")
    .on(table.accountId, table.checksum)
    .where(sql`${table.checksum} IS NOT NULL`),
}));

export const insertTransactionSchema = createInsertSchema(transactions, {
  accountId: z.number().int().positive(),
  toAccountId: z.number().int().positive().optional().nullable(),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), "Invalid date"),
  amount: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num !== 0;
  }, "Amount must be a non-zero number"),
  description: z.string().min(1, "Description is required"),
  category: z.string().optional().nullable(),
  type: z.enum(transactionTypes),
  status: z.enum(transactionStatuses).optional(),
  notes: z.string().optional().nullable(),
  externalId: z.string().optional().nullable(),
  source: z.enum(transactionSources).optional(),
  checksum: z.string().optional().nullable(),
  importSessionId: z.number().int().positive().optional().nullable(),
}).omit({ id: true, createdAt: true }).refine(
  (data) => {
    if (data.type === "transfer" && !data.toAccountId) {
      return false;
    }
    return true;
  },
  { message: "Transfer transactions require toAccountId", path: ["toAccountId"] }
);

export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Transaction = typeof transactions.$inferSelect;

// Import Session Item Outcomes
export const importOutcomes = ["imported", "duplicate", "error", "skipped"] as const;
export type ImportOutcome = typeof importOutcomes[number];

// Import Session Items Table
export const importSessionItems = pgTable("import_session_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  sessionId: integer("session_id").notNull().references(() => importSessions.id, { onDelete: "cascade" }),
  transactionId: integer("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
  outcome: text("outcome").notNull(), // ImportOutcome
  rowData: text("row_data").notNull(), // JSON of original row
  errorMessage: text("error_message"),
});

export const insertImportSessionItemSchema = createInsertSchema(importSessionItems, {
  sessionId: z.number().int().positive(),
  transactionId: z.number().int().positive().optional().nullable(),
  outcome: z.enum(importOutcomes),
  rowData: z.string(),
  errorMessage: z.string().optional().nullable(),
}).omit({ id: true });

export type InsertImportSessionItem = z.infer<typeof insertImportSessionItemSchema>;
export type ImportSessionItem = typeof importSessionItems.$inferSelect;

// Import Mappings Table (persists column mapping per institution)
export const importMappings = pgTable("import_mappings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  institution: text("institution").notNull(),
  format: text("format").notNull(), // ImportFormat
  mapping: text("mapping").notNull(), // JSON column mapping
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  // Unique constraint on institution + format
  institutionFormatIdx: uniqueIndex("import_mappings_institution_format_idx")
    .on(table.institution, table.format),
}));

export const insertImportMappingSchema = createInsertSchema(importMappings, {
  institution: z.string().min(1),
  format: z.enum(importFormats),
  mapping: z.string(), // JSON string
}).omit({ id: true, createdAt: true, updatedAt: true });

export type InsertImportMapping = z.infer<typeof insertImportMappingSchema>;
export type ImportMapping = typeof importMappings.$inferSelect;
