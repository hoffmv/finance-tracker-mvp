import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { LineChart, AlertCircle, TrendingUp, TrendingDown } from "lucide-react";
import { LineChart as RechartsLineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { type Account } from "@shared/schema";

interface ForecastData {
  start: string;
  days: number;
  series: Array<{
    date: string;
    balances: Record<number, number>;
  }>;
}

export default function Forecast() {
  const [days, setDays] = useState(90);

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ['/api/accounts'],
  });

  const { data: forecast, isLoading } = useQuery<ForecastData>({
    queryKey: ['/api/forecast', days],
    queryFn: async () => {
      const result = await apiRequest('POST', '/api/forecast', { days });
      return result as ForecastData;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-96" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!forecast || !forecast.series || forecast.series.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Cash Flow Forecast</h1>
          <p className="text-muted-foreground">
            Project your account balances into the future.
          </p>
        </div>
        <EmptyState
          icon={LineChart}
          title="No forecast data available"
          description="Add accounts, income rules, and bills to see your cash flow forecast."
        />
      </div>
    );
  }

  // Transform data for chart
  const chartData = forecast.series.map((point) => {
    const total = Object.values(point.balances).reduce((sum, val) => sum + val, 0);
    const date = new Date(point.date);
    return {
      date: `${date.getMonth() + 1}/${date.getDate()}`,
      fullDate: point.date,
      total,
      ...point.balances,
    };
  });

  // Find low points
  const lowPoints = chartData.filter(d => d.total < 0);
  const minBalance = Math.min(...chartData.map(d => d.total));
  const maxBalance = Math.max(...chartData.map(d => d.total));
  const endBalance = chartData[chartData.length - 1].total;
  const startBalance = chartData[0].total;
  const change = endBalance - startBalance;

  const getAccountName = (accountId: number) => {
    return accounts?.find(a => a.id === accountId)?.name || `Account #${accountId}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Cash Flow Forecast</h1>
          <p className="text-muted-foreground">
            Project your account balances up to 90 days ahead.
          </p>
        </div>
      </div>

      <Tabs value={days.toString()} onValueChange={(val) => setDays(parseInt(val))}>
        <TabsList>
          <TabsTrigger value="30" data-testid="tab-30-days">30 Days</TabsTrigger>
          <TabsTrigger value="60" data-testid="tab-60-days">60 Days</TabsTrigger>
          <TabsTrigger value="90" data-testid="tab-90-days">90 Days</TabsTrigger>
        </TabsList>

        <TabsContent value={days.toString()} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Current Total
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold font-mono">
                  ${startBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Projected Balance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold font-mono ${endBalance < 0 ? 'text-destructive' : ''}`}>
                  ${endBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div className={`text-xs mt-1 ${change >= 0 ? 'text-chart-2' : 'text-destructive'}`}>
                  {change >= 0 ? '+' : ''}${change.toLocaleString('en-US', { minimumFractionDigits: 2 })} ({days} days)
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Balance Range
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm space-y-1">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-chart-2" />
                    <span className="font-mono">${maxBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-destructive" />
                    <span className="font-mono">${minBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {lowPoints.length > 0 && (
            <Card className="border-destructive/50 bg-destructive/5">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-destructive" />
                  <CardTitle className="text-base">Overdraft Warning</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Your forecast shows {lowPoints.length} day(s) with negative balances. 
                  Consider reviewing the <strong>Transfers</strong> page for recommendations.
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Total Balance Projection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsLineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      tickFormatter={(value) => `$${value.toLocaleString()}`}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="rounded-lg border bg-background p-3 shadow-md">
                              <div className="text-sm font-medium mb-1">
                                {new Date(payload[0].payload.fullDate).toLocaleDateString()}
                              </div>
                              <div className="text-lg font-bold font-mono">
                                ${payload[0].value?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="total" 
                      stroke="hsl(var(--chart-1))" 
                      strokeWidth={2}
                      dot={false}
                      name="Total Balance"
                    />
                  </RechartsLineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Daily Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {chartData.slice(0, 30).map((day, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-md bg-muted/50 text-sm"
                    data-testid={`forecast-day-${idx}`}
                  >
                    <span className="text-muted-foreground">
                      {new Date(day.fullDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                    <span className={`font-mono font-semibold ${day.total < 0 ? 'text-destructive' : ''}`}>
                      ${day.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
