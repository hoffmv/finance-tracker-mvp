import { 
  type Account, 
  type InsertAccount,
  type IncomeRule,
  type InsertIncomeRule,
  type Bill,
  type InsertBill,
  type Goal,
  type InsertGoal
} from "@shared/schema";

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
}

export class MemStorage implements IStorage {
  private accounts: Map<number, Account>;
  private incomeRules: Map<number, IncomeRule>;
  private bills: Map<number, Bill>;
  private goals: Map<number, Goal>;
  private accountIdCounter: number;
  private incomeRuleIdCounter: number;
  private billIdCounter: number;
  private goalIdCounter: number;

  constructor() {
    this.accounts = new Map();
    this.incomeRules = new Map();
    this.bills = new Map();
    this.goals = new Map();
    this.accountIdCounter = 1;
    this.incomeRuleIdCounter = 1;
    this.billIdCounter = 1;
    this.goalIdCounter = 1;
  }

  // Accounts
  async getAccounts(): Promise<Account[]> {
    return Array.from(this.accounts.values());
  }

  async getAccount(id: number): Promise<Account | undefined> {
    return this.accounts.get(id);
  }

  async createAccount(insertAccount: InsertAccount): Promise<Account> {
    const id = this.accountIdCounter++;
    const account: Account = {
      id,
      ...insertAccount,
      balance: insertAccount.balance ?? 0,
      interestRateApr: insertAccount.interestRateApr ?? 0,
      availableDelayDays: insertAccount.availableDelayDays ?? 0,
    };
    this.accounts.set(id, account);
    return account;
  }

  async updateAccount(id: number, updates: Partial<InsertAccount>): Promise<Account | undefined> {
    const existing = this.accounts.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates };
    this.accounts.set(id, updated);
    return updated;
  }

  async deleteAccount(id: number): Promise<boolean> {
    return this.accounts.delete(id);
  }

  // Income Rules
  async getIncomeRules(): Promise<IncomeRule[]> {
    return Array.from(this.incomeRules.values());
  }

  async getIncomeRule(id: number): Promise<IncomeRule | undefined> {
    return this.incomeRules.get(id);
  }

  async createIncomeRule(insertRule: InsertIncomeRule): Promise<IncomeRule> {
    const id = this.incomeRuleIdCounter++;
    const rule: IncomeRule = { id, ...insertRule };
    this.incomeRules.set(id, rule);
    return rule;
  }

  async updateIncomeRule(id: number, updates: Partial<InsertIncomeRule>): Promise<IncomeRule | undefined> {
    const existing = this.incomeRules.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates };
    this.incomeRules.set(id, updated);
    return updated;
  }

  async deleteIncomeRule(id: number): Promise<boolean> {
    return this.incomeRules.delete(id);
  }

  // Bills
  async getBills(): Promise<Bill[]> {
    return Array.from(this.bills.values());
  }

  async getBill(id: number): Promise<Bill | undefined> {
    return this.bills.get(id);
  }

  async createBill(insertBill: InsertBill): Promise<Bill> {
    const id = this.billIdCounter++;
    const bill: Bill = {
      id,
      ...insertBill,
      apr: insertBill.apr ?? 0,
    };
    this.bills.set(id, bill);
    return bill;
  }

  async updateBill(id: number, updates: Partial<InsertBill>): Promise<Bill | undefined> {
    const existing = this.bills.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates };
    this.bills.set(id, updated);
    return updated;
  }

  async deleteBill(id: number): Promise<boolean> {
    return this.bills.delete(id);
  }

  // Goals
  async getGoals(): Promise<Goal[]> {
    return Array.from(this.goals.values());
  }

  async getGoal(id: number): Promise<Goal | undefined> {
    return this.goals.get(id);
  }

  async createGoal(insertGoal: InsertGoal): Promise<Goal> {
    const id = this.goalIdCounter++;
    const goal: Goal = {
      id,
      ...insertGoal,
      priority: insertGoal.priority ?? 999,
      currentAmount: insertGoal.currentAmount ?? 0,
      targetDate: insertGoal.targetDate,
    };
    this.goals.set(id, goal);
    return goal;
  }

  async updateGoal(id: number, updates: Partial<InsertGoal>): Promise<Goal | undefined> {
    const existing = this.goals.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...updates };
    this.goals.set(id, updated);
    return updated;
  }

  async deleteGoal(id: number): Promise<boolean> {
    return this.goals.delete(id);
  }
}

export const storage = new MemStorage();
