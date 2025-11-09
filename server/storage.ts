import { 
  type Account, 
  type InsertAccount,
  type IncomeRule,
  type InsertIncomeRule,
  type Bill,
  type InsertBill,
  type Goal,
  type InsertGoal,
  type Transaction,
  type InsertTransaction,
  type ImportSession,
  type InsertImportSession,
  type ImportSessionItem,
  type InsertImportSessionItem,
  accounts,
  incomeRules,
  bills,
  goals,
  transactions,
  importSessions,
  importSessionItems
} from "@shared/schema";
import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { eq, and, inArray, or, sql, gte, lte, like, desc, count as drizzleCount } from "drizzle-orm";
import ws from "ws";

export interface TransactionFilters {
  accountIds?: number[];
  dateFrom?: string;
  dateTo?: string;
  types?: string[];
  statuses?: string[];
  amountMin?: number;
  amountMax?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TransactionListResult {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TransactionSummary {
  count: number;
  total: number;
}

neonConfig.webSocketConstructor = ws;

export interface IStorage {
  // Accounts
  getAccounts(): Promise<Account[]>;
  getAccount(id: number): Promise<Account | undefined>;
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccount(id: number, account: Partial<InsertAccount>): Promise<Account | undefined>;
  deleteAccount(id: number): Promise<boolean>;

  // Income Rules
  getIncomeRules(): Promise<IncomeRule[]>;
  getIncomeRule(id: number): Promise<IncomeRule | undefined>;
  createIncomeRule(rule: InsertIncomeRule): Promise<IncomeRule>;
  updateIncomeRule(id: number, rule: Partial<InsertIncomeRule>): Promise<IncomeRule | undefined>;
  deleteIncomeRule(id: number): Promise<boolean>;

  // Bills
  getBills(): Promise<Bill[]>;
  getBill(id: number): Promise<Bill | undefined>;
  createBill(bill: InsertBill): Promise<Bill>;
  updateBill(id: number, bill: Partial<InsertBill>): Promise<Bill | undefined>;
  deleteBill(id: number): Promise<boolean>;

  // Goals
  getGoals(): Promise<Goal[]>;
  getGoal(id: number): Promise<Goal | undefined>;
  createGoal(goal: InsertGoal): Promise<Goal>;
  updateGoal(id: number, goal: Partial<InsertGoal>): Promise<Goal | undefined>;
  deleteGoal(id: number): Promise<boolean>;

  // Transactions
  getTransactions(filters?: TransactionFilters): Promise<TransactionListResult>;
  getTransactionSummary(filters?: Omit<TransactionFilters, 'page' | 'limit'>): Promise<TransactionSummary>;
  getTransaction(id: number): Promise<Transaction | undefined>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: number, transaction: Partial<InsertTransaction>): Promise<Transaction | undefined>;
  deleteTransaction(id: number): Promise<boolean>;
  findTransactionByChecksum(accountId: number, checksum: string): Promise<Transaction | undefined>;

  // Import Sessions
  createImportSession(session: InsertImportSession): Promise<ImportSession>;
  updateImportSession(id: number, session: Partial<InsertImportSession>): Promise<ImportSession | undefined>;
  createImportSessionItem(item: InsertImportSessionItem): Promise<ImportSessionItem>;
}

export class PostgresStorage implements IStorage {
  private db;

  constructor() {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    this.db = drizzle(pool);
  }

  // Accounts
  async getAccounts(): Promise<(Account & { computedBalance: number })[]> {
    const allAccounts = await this.db.select().from(accounts);
    
    // Compute balances for each account
    const accountsWithComputedBalance = await Promise.all(
      allAccounts.map(async (account) => {
        const computedBalance = await this.computeAccountBalance(account.id);
        return {
          ...account,
          computedBalance
        };
      })
    );
    
    return accountsWithComputedBalance;
  }

  private async computeAccountBalance(accountId: number): Promise<number> {
    // Get all posted and reconciled transactions for this account
    const result = await this.db
      .select({
        type: transactions.type,
        amount: transactions.amount,
        accountId: transactions.accountId,
        toAccountId: transactions.toAccountId,
      })
      .from(transactions)
      .where(
        and(
          or(
            eq(transactions.accountId, accountId),
            eq(transactions.toAccountId, accountId)
          ),
          inArray(transactions.status, ['posted', 'reconciled'])
        )
      );

    // Get base balance
    const accountResult = await this.db
      .select({ balance: accounts.balance })
      .from(accounts)
      .where(eq(accounts.id, accountId));
    
    const baseBalance = accountResult[0]?.balance ?? 0;

    // Compute sum based on transaction types
    let transactionSum = 0;
    for (const txn of result) {
      const amount = parseFloat(txn.amount);
      
      if (txn.type === 'income' && txn.accountId === accountId) {
        transactionSum += amount;
      } else if (txn.type === 'expense' && txn.accountId === accountId) {
        transactionSum -= amount;
      } else if (txn.type === 'adjustment' && txn.accountId === accountId) {
        transactionSum += amount; // Adjustments are signed
      } else if (txn.type === 'transfer') {
        if (txn.accountId === accountId) {
          transactionSum -= amount; // Money leaving this account
        } else if (txn.toAccountId === accountId) {
          transactionSum += amount; // Money arriving to this account
        }
      }
    }

    return baseBalance + transactionSum;
  }

  async getAccount(id: number): Promise<(Account & { computedBalance: number }) | undefined> {
    const result = await this.db.select().from(accounts).where(eq(accounts.id, id));
    if (!result[0]) return undefined;
    
    const computedBalance = await this.computeAccountBalance(id);
    return {
      ...result[0],
      computedBalance
    };
  }

  async createAccount(insertAccount: InsertAccount): Promise<Account> {
    const result = await this.db.insert(accounts).values(insertAccount).returning();
    return result[0];
  }

  async updateAccount(id: number, updates: Partial<InsertAccount>): Promise<Account | undefined> {
    const result = await this.db
      .update(accounts)
      .set(updates)
      .where(eq(accounts.id, id))
      .returning();
    return result[0];
  }

  async deleteAccount(id: number): Promise<boolean> {
    const result = await this.db.delete(accounts).where(eq(accounts.id, id)).returning();
    return result.length > 0;
  }

  // Income Rules
  async getIncomeRules(): Promise<IncomeRule[]> {
    return await this.db.select().from(incomeRules);
  }

  async getIncomeRule(id: number): Promise<IncomeRule | undefined> {
    const result = await this.db.select().from(incomeRules).where(eq(incomeRules.id, id));
    return result[0];
  }

  async createIncomeRule(insertRule: InsertIncomeRule): Promise<IncomeRule> {
    const result = await this.db.insert(incomeRules).values(insertRule).returning();
    return result[0];
  }

  async updateIncomeRule(id: number, updates: Partial<InsertIncomeRule>): Promise<IncomeRule | undefined> {
    const result = await this.db
      .update(incomeRules)
      .set(updates)
      .where(eq(incomeRules.id, id))
      .returning();
    return result[0];
  }

  async deleteIncomeRule(id: number): Promise<boolean> {
    const result = await this.db.delete(incomeRules).where(eq(incomeRules.id, id)).returning();
    return result.length > 0;
  }

  // Bills
  async getBills(): Promise<Bill[]> {
    return await this.db.select().from(bills);
  }

  async getBill(id: number): Promise<Bill | undefined> {
    const result = await this.db.select().from(bills).where(eq(bills.id, id));
    return result[0];
  }

  async createBill(insertBill: InsertBill): Promise<Bill> {
    const result = await this.db.insert(bills).values(insertBill).returning();
    return result[0];
  }

  async updateBill(id: number, updates: Partial<InsertBill>): Promise<Bill | undefined> {
    const result = await this.db
      .update(bills)
      .set(updates)
      .where(eq(bills.id, id))
      .returning();
    return result[0];
  }

  async deleteBill(id: number): Promise<boolean> {
    const result = await this.db.delete(bills).where(eq(bills.id, id)).returning();
    return result.length > 0;
  }

  // Goals
  async getGoals(): Promise<Goal[]> {
    return await this.db.select().from(goals);
  }

  async getGoal(id: number): Promise<Goal | undefined> {
    const result = await this.db.select().from(goals).where(eq(goals.id, id));
    return result[0];
  }

  async createGoal(insertGoal: InsertGoal): Promise<Goal> {
    const result = await this.db.insert(goals).values(insertGoal).returning();
    return result[0];
  }

  async updateGoal(id: number, updates: Partial<InsertGoal>): Promise<Goal | undefined> {
    const result = await this.db
      .update(goals)
      .set(updates)
      .where(eq(goals.id, id))
      .returning();
    return result[0];
  }

  async deleteGoal(id: number): Promise<boolean> {
    const result = await this.db.delete(goals).where(eq(goals.id, id)).returning();
    return result.length > 0;
  }

  // Transactions
  async getTransactions(filters?: TransactionFilters): Promise<TransactionListResult> {
    // Validate and clamp pagination parameters
    const page = Math.max(1, filters?.page || 1);
    const limit = Math.max(1, Math.min(200, filters?.limit || 50));
    const offset = (page - 1) * limit;

    // Build where conditions
    const conditions = this.buildTransactionFilters(filters);

    // Get total count
    const countResult = await this.db
      .select({ count: drizzleCount() })
      .from(transactions)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    // Parse count result (may be string, bigint, or number depending on driver)
    const total = parseInt(String(countResult[0]?.count || 0), 10);

    // Get transactions with pagination
    const results = await this.db
      .select()
      .from(transactions)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(transactions.date), desc(transactions.id))
      .limit(limit)
      .offset(offset);

    return {
      transactions: results,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getTransactionSummary(filters?: Omit<TransactionFilters, 'page' | 'limit'>): Promise<TransactionSummary> {
    const conditions = this.buildTransactionFilters(filters);

    const result = await this.db
      .select({
        count: drizzleCount(),
        total: sql<string>`
          COALESCE(
            SUM(
              CASE 
                WHEN ${transactions.type} = 'income' THEN CAST(${transactions.amount} AS DECIMAL)
                WHEN ${transactions.type} = 'expense' THEN -CAST(${transactions.amount} AS DECIMAL)
                WHEN ${transactions.type} = 'adjustment' THEN CAST(${transactions.amount} AS DECIMAL)
                ELSE 0
              END
            ),
            0
          )
        `
      })
      .from(transactions)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return {
      count: parseInt(String(result[0]?.count || 0), 10),
      total: parseFloat(String(result[0]?.total || 0))
    };
  }

  private buildTransactionFilters(filters?: TransactionFilters): any[] {
    const conditions: any[] = [];

    if (!filters) return conditions;

    // Account filter (multi-select) - include both accountId and toAccountId for transfers
    if (filters.accountIds && filters.accountIds.length > 0) {
      conditions.push(
        or(
          inArray(transactions.accountId, filters.accountIds),
          inArray(transactions.toAccountId, filters.accountIds)
        )
      );
    }

    // Date range filter
    if (filters.dateFrom) {
      conditions.push(gte(transactions.date, filters.dateFrom));
    }
    if (filters.dateTo) {
      conditions.push(lte(transactions.date, filters.dateTo));
    }

    // Type filter (multi-select)
    if (filters.types && filters.types.length > 0) {
      conditions.push(inArray(transactions.type, filters.types));
    }

    // Status filter (multi-select)
    if (filters.statuses && filters.statuses.length > 0) {
      conditions.push(inArray(transactions.status, filters.statuses));
    }

    // Amount range filter (amount is stored as text, cast to decimal for comparison)
    if (filters.amountMin !== undefined) {
      conditions.push(gte(sql`CAST(${transactions.amount} AS DECIMAL)`, filters.amountMin));
    }
    if (filters.amountMax !== undefined) {
      conditions.push(lte(sql`CAST(${transactions.amount} AS DECIMAL)`, filters.amountMax));
    }

    // Text search on description (case-insensitive using ILIKE)
    if (filters.search) {
      conditions.push(sql`${transactions.description} ILIKE ${`%${filters.search}%`}`);
    }

    return conditions;
  }

  async getTransaction(id: number): Promise<Transaction | undefined> {
    const result = await this.db.select().from(transactions).where(eq(transactions.id, id));
    return result[0];
  }

  async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
    const result = await this.db.insert(transactions).values(insertTransaction).returning();
    return result[0];
  }

  async updateTransaction(id: number, updates: Partial<InsertTransaction>): Promise<Transaction | undefined> {
    const result = await this.db
      .update(transactions)
      .set(updates)
      .where(eq(transactions.id, id))
      .returning();
    return result[0];
  }

  async deleteTransaction(id: number): Promise<boolean> {
    const result = await this.db.delete(transactions).where(eq(transactions.id, id)).returning();
    return result.length > 0;
  }

  async findTransactionByChecksum(accountId: number, checksum: string): Promise<Transaction | undefined> {
    const result = await this.db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.accountId, accountId),
        eq(transactions.checksum, checksum)
      ));
    return result[0];
  }

  // Import Sessions
  async createImportSession(insertSession: InsertImportSession): Promise<ImportSession> {
    const result = await this.db.insert(importSessions).values(insertSession).returning();
    return result[0];
  }

  async updateImportSession(id: number, updates: Partial<InsertImportSession>): Promise<ImportSession | undefined> {
    const result = await this.db
      .update(importSessions)
      .set(updates)
      .where(eq(importSessions.id, id))
      .returning();
    return result[0];
  }

  async createImportSessionItem(insertItem: InsertImportSessionItem): Promise<ImportSessionItem> {
    const result = await this.db.insert(importSessionItems).values(insertItem).returning();
    return result[0];
  }
}

export const storage = new PostgresStorage();
