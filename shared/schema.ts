import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, date as pgDate } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Account Types
export const accountTypes = ["checking", "savings", "credit_card", "loan", "investment"] as const;
export type AccountType = typeof accountTypes[number];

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
