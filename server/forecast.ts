import { type Account, type IncomeRule, type Bill } from "@shared/schema";

const WEEKMAP: Record<string, number> = {
  mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6
};

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function dateToString(date: Date): string {
  return date.toISOString().split('T')[0];
}

function nextIncomeDates(today: Date, frequency: string, daySpec: string, days: number): Date[] {
  const out: Date[] = [];
  const end = addDays(today, days);

  if (frequency === "weekly") {
    const target = WEEKMAP[daySpec.toLowerCase()];
    if (target === undefined) return [];
    
    let d = new Date(today);
    const dayDiff = (target - d.getDay() + 7) % 7;
    d = addDays(d, dayDiff);
    
    while (d <= end) {
      out.push(new Date(d));
      d = addDays(d, 7);
    }
  } else if (frequency === "biweekly") {
    const target = WEEKMAP[daySpec.toLowerCase()];
    if (target === undefined) return [];
    
    let d = new Date(today);
    const dayDiff = (target - d.getDay() + 7) % 7;
    d = addDays(d, dayDiff);
    
    while (d <= end) {
      out.push(new Date(d));
      d = addDays(d, 14);
    }
  } else if (frequency === "semimonthly") {
    const parts = daySpec.split(",").map(x => parseInt(x.trim()));
    
    for (let i = 0; i <= days; i++) {
      const dd = addDays(today, i);
      if (parts.includes(dd.getDate())) {
        out.push(new Date(dd));
      }
    }
  } else if (frequency === "monthly") {
    const day = parseInt(daySpec);
    let cur = new Date(today.getFullYear(), today.getMonth(), Math.min(day, 28));
    
    if (cur < today) {
      cur = addMonths(cur, 1);
      cur.setDate(Math.min(day, 28));
    }
    
    while (cur <= end) {
      out.push(new Date(cur));
      cur = addMonths(cur, 1);
      cur.setDate(Math.min(day, 28));
    }
  } else if (frequency === "quarterly") {
    const day = parseInt(daySpec);
    let cur = new Date(today.getFullYear(), today.getMonth(), Math.min(day, 28));
    
    if (cur < today) {
      cur = addMonths(cur, 3);
      cur.setDate(Math.min(day, 28));
    }
    
    while (cur <= end) {
      out.push(new Date(cur));
      cur = addMonths(cur, 3);
      cur.setDate(Math.min(day, 28));
    }
  } else if (frequency === "annual") {
    const [m, d] = daySpec.split("-").map(x => parseInt(x));
    let cur = new Date(today.getFullYear(), m - 1, Math.min(d, 28));
    
    if (cur < today) {
      cur = new Date(today.getFullYear() + 1, m - 1, Math.min(d, 28));
    }
    
    while (cur <= end) {
      out.push(new Date(cur));
      cur = new Date(cur.getFullYear() + 1, m - 1, Math.min(d, 28));
    }
  }

  return out;
}

function nextBillDates(today: Date, frequency: string, daySpec: string, days: number): Date[] {
  const out: Date[] = [];
  const end = addDays(today, days);

  if (frequency === "monthly") {
    return nextIncomeDates(today, "monthly", daySpec, days);
  }

  if (frequency === "semimonthly") {
    return nextIncomeDates(today, "semimonthly", daySpec, days);
  }

  if (frequency === "quarterly") {
    const day = parseInt(daySpec);
    let cur = new Date(today.getFullYear(), today.getMonth(), Math.min(day, 28));
    
    if (cur < today) {
      cur = addMonths(cur, 3);
      cur.setDate(Math.min(day, 28));
    }
    
    while (cur <= end) {
      out.push(new Date(cur));
      cur = addMonths(cur, 3);
      cur.setDate(Math.min(day, 28));
    }
  }

  if (frequency === "annual") {
    const [m, d] = daySpec.split("-").map(x => parseInt(x));
    let cur = new Date(today.getFullYear(), m - 1, Math.min(d, 28));
    
    if (cur < today) {
      cur = new Date(today.getFullYear() + 1, m - 1, Math.min(d, 28));
    }
    
    while (cur <= end) {
      out.push(new Date(cur));
      cur = new Date(cur.getFullYear() + 1, m - 1, Math.min(d, 28));
    }
  }

  return out;
}

export interface ForecastSeries {
  date: string;
  balances: Record<number, number>;
}

export interface ForecastResult {
  start: string;
  days: number;
  series: ForecastSeries[];
}

export function simulateForecast(
  accounts: Account[],
  incomeRules: IncomeRule[],
  bills: Bill[],
  days: number = 90
): ForecastResult {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const balances: Record<number, number> = {};
  accounts.forEach(acc => {
    balances[acc.id] = acc.balance;
  });

  const calendar: Record<string, { income: IncomeRule[], bills: Bill[] }> = {};
  
  for (let i = 0; i <= days; i++) {
    const dd = addDays(today, i);
    const key = dateToString(dd);
    calendar[key] = { income: [], bills: [] };
  }

  incomeRules.forEach(rule => {
    const dates = nextIncomeDates(today, rule.frequency, rule.daySpec, days);
    dates.forEach(dt => {
      const key = dateToString(dt);
      if (calendar[key]) {
        calendar[key].income.push(rule);
      }
    });
  });

  bills.forEach(bill => {
    const dates = nextBillDates(today, bill.frequency, bill.daySpec, days);
    dates.forEach(dt => {
      const key = dateToString(dt);
      if (calendar[key]) {
        calendar[key].bills.push(bill);
      }
    });
  });

  const series: ForecastSeries[] = [];

  for (let i = 0; i <= days; i++) {
    const day = addDays(today, i);
    const key = dateToString(day);

    calendar[key].income.forEach(rule => {
      balances[rule.accountId] = (balances[rule.accountId] || 0) + rule.amount;
    });

    calendar[key].bills.forEach(bill => {
      balances[bill.payFromAccountId] = (balances[bill.payFromAccountId] || 0) - bill.amount;
      if (bill.debtAccountId) {
        balances[bill.debtAccountId] = (balances[bill.debtAccountId] || 0) + bill.amount;
      }
    });

    series.push({
      date: key,
      balances: { ...balances }
    });
  }

  return {
    start: dateToString(today),
    days,
    series
  };
}

export interface TransferRecommendation {
  date: string;
  from_account_id: number;
  to_account_id: number;
  amount: number;
}

export function transferRecommendations(
  accounts: Account[],
  incomeRules: IncomeRule[],
  bills: Bill[],
  days: number = 30
): TransferRecommendation[] {
  const forecast = simulateForecast(accounts, incomeRules, bills, days);
  const recs: TransferRecommendation[] = [];

  forecast.series.forEach(point => {
    const bals = { ...point.balances };
    const negatives = Object.entries(bals)
      .filter(([_, v]) => v < 0)
      .map(([k, v]) => ({ id: parseInt(k), balance: v }));

    if (negatives.length === 0) return;

    const positives = Object.entries(bals)
      .filter(([_, v]) => v > 0)
      .map(([k, v]) => ({ id: parseInt(k), balance: v }))
      .sort((a, b) => b.balance - a.balance);

    negatives.forEach(neg => {
      let need = -neg.balance;

      positives.forEach(pos => {
        if (need <= 0 || pos.balance <= 0) return;

        const amt = Math.min(need, pos.balance);
        recs.push({
          date: point.date,
          from_account_id: pos.id,
          to_account_id: neg.id,
          amount: parseFloat(amt.toFixed(2))
        });

        bals[pos.id] -= amt;
        bals[neg.id] += amt;
        pos.balance -= amt;
        need -= amt;
      });
    });
  });

  // Collapse same-day transfers
  const agg: Record<string, TransferRecommendation> = {};
  recs.forEach(r => {
    const key = `${r.date}:${r.from_account_id}->${r.to_account_id}`;
    if (!agg[key]) {
      agg[key] = r;
    } else {
      agg[key].amount = parseFloat((agg[key].amount + r.amount).toFixed(2));
    }
  });

  return Object.values(agg);
}
