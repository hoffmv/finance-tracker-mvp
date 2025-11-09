import { useQuery } from "@tanstack/react-query";
import { AccountCard } from "@/components/account-card";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { type Account, type Bill, type IncomeRule } from "@shared/schema";
import { Wallet, TrendingUp, TrendingDown, Plus, Receipt, DollarSign } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: accounts, isLoading: accountsLoading } = useQuery<Account[]>({
    queryKey: ['/api/accounts'],
  });

  const { data: income, isLoading: incomeLoading } = useQuery<IncomeRule[]>({
    queryKey: ['/api/income-rules'],
  });

  const { data: bills, isLoading: billsLoading } = useQuery<Bill[]>({
    queryKey: ['/api/bills'],
  });

  const isLoading = accountsLoading || incomeLoading || billsLoading;

  const stats = {
    totalBalance: accounts?.reduce((sum, acc) => sum + ((acc as any).computedBalance ?? acc.balance), 0) || 0,
    accountCount: accounts?.length || 0,
    monthlyIncome: income?.reduce((sum, rule) => {
      const multiplier = rule.frequency === 'weekly' ? 4.33 : rule.frequency === 'biweekly' ? 2.17 : rule.frequency === 'semimonthly' ? 2 : 1;
      return sum + (rule.amount * multiplier);
    }, 0) || 0,
    monthlyExpenses: bills?.filter(b => b.frequency === 'monthly' || b.frequency === 'semimonthly')
      .reduce((sum, bill) => {
        const multiplier = bill.frequency === 'semimonthly' ? 2 : 1;
        return sum + (bill.amount * multiplier);
      }, 0) || 0,
  };

  const upcomingBills = bills?.slice(0, 5) || [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (!accounts || accounts.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title="No accounts yet"
        description="Get started by adding your first account to begin tracking your finances."
        actionLabel="Add Account"
        onAction={() => window.location.href = '/accounts'}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here's your financial overview.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Balance"
          value={`$${stats.totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${stats.accountCount} accounts`}
          icon={Wallet}
        />
        <StatCard
          title="Monthly Income"
          value={`$${stats.monthlyIncome.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${income?.length || 0} sources`}
          icon={TrendingUp}
        />
        <StatCard
          title="Monthly Expenses"
          value={`$${stats.monthlyExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${bills?.length || 0} bills`}
          icon={TrendingDown}
        />
        <StatCard
          title="Net Cash Flow"
          value={`$${(stats.monthlyIncome - stats.monthlyExpenses).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle="per month"
          icon={DollarSign}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
            <CardTitle className="text-lg font-semibold">Accounts</CardTitle>
            <Link href="/accounts">
              <Button variant="ghost" size="sm" data-testid="button-view-all-accounts">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {accounts.slice(0, 4).map((account) => {
              const displayBalance = (account as any).computedBalance ?? account.balance;
              return (
                <div
                  key={account.id}
                  className="flex items-center justify-between p-3 rounded-md bg-muted/50 hover-elevate"
                  data-testid={`account-summary-${account.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{account.name}</div>
                    <div className="text-xs text-muted-foreground capitalize">{account.type.replace('_', ' ')}</div>
                  </div>
                  <div className={`text-base font-mono font-semibold ${displayBalance < 0 ? 'text-destructive' : ''}`}>
                    ${Math.abs(displayBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
            <CardTitle className="text-lg font-semibold">Upcoming Bills</CardTitle>
            <Link href="/bills">
              <Button variant="ghost" size="sm" data-testid="button-view-all-bills">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingBills.length > 0 ? (
              upcomingBills.map((bill) => (
                <div
                  key={bill.id}
                  className="flex items-center justify-between p-3 rounded-md bg-muted/50"
                  data-testid={`bill-summary-${bill.id}`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 rounded-md bg-background">
                      <Receipt className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{bill.payee}</div>
                      <div className="text-xs text-muted-foreground capitalize">{bill.frequency}</div>
                    </div>
                  </div>
                  <div className="text-base font-mono font-semibold">
                    ${bill.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm">
                No bills configured yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3">
        <Link href="/forecast">
          <Button data-testid="button-view-forecast">
            View Forecast
          </Button>
        </Link>
        <Link href="/accounts">
          <Button variant="outline" data-testid="button-add-account">
            <Plus className="w-4 h-4 mr-2" />
            Add Account
          </Button>
        </Link>
      </div>
    </div>
  );
}
