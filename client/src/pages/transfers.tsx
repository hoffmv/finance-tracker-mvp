import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { ArrowRightLeft, ArrowRight, Info, Download, Clipboard } from "lucide-react";
import { type Account } from "@shared/schema";

interface TransferRecommendation {
  date: string;
  from_account_id: number;
  to_account_id: number;
  amount: number;
}

interface TransferResponse {
  recommendations: TransferRecommendation[];
}

export default function Transfers() {
  const [days, setDays] = useState(30);

  const { data: accounts, isLoading: accountsLoading } = useQuery<Account[]>({
    queryKey: ["/api/accounts"],
  });

  const { data: transferData, isLoading: transfersLoading, isFetching } = useQuery<TransferResponse>({
    queryKey: ["/api/transfer-recommendations", days],
    queryFn: async () => {
      const result = await apiRequest("POST", "/api/transfer-recommendations", { days });
      return await result.json();
    },
  });

  const loading = accountsLoading || transfersLoading;

  const getAccountName = (accountId: number) => {
    const acc = accounts?.find(a => a.id === accountId);
    if (!acc) return `Account #${accountId}`;
    const suffix = acc.numberMasked ? ` (${acc.numberMasked})` : "";
    return `${acc.name}${suffix}`;
  };

  const recommendations = transferData?.recommendations ?? [];

  // Group by date (stable)
  const groupedByDate = useMemo(() => {
    const g: Record<string, TransferRecommendation[]> = {};
    for (const rec of recommendations) {
      if (!g[rec.date]) g[rec.date] = [];
      g[rec.date].push(rec);
    }
    return g;
  }, [recommendations]);

  // CSV export for the current horizon
  function downloadCsv() {
    const header = ["date", "from_account", "to_account", "amount"];
    const rows = recommendations.map(r => [
      r.date,
      getAccountName(r.from_account_id).replace(/,/g, ""),
      getAccountName(r.to_account_id).replace(/,/g, ""),
      r.amount.toFixed(2),
    ]);
    const csv = [header, ...rows].map(cols => cols.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transfer_recommendations_${days}d.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function copyDay(date: string, transfers: TransferRecommendation[]) {
    const lines = transfers.map(t => {
      const from = getAccountName(t.from_account_id);
      const to = getAccountName(t.to_account_id);
      return `${date} — Move $${t.amount.toFixed(2)} from ${from} → ${to}`;
    });
    const text = lines.join("\n");
    await navigator.clipboard.writeText(text);
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Transfer Recommendations</h1>
          <p className="text-muted-foreground">
            Smart suggestions to prevent overdrafts and keep goals funded. Execute transfers in your bank app.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={days === 7 ? "default" : "outline"}
            size="sm"
            onClick={() => setDays(7)}
            data-testid="button-7-days"
            disabled={isFetching}
          >
            7 Days
          </Button>
          <Button
            variant={days === 30 ? "default" : "outline"}
            size="sm"
            onClick={() => setDays(30)}
            data-testid="button-30-days"
            disabled={isFetching}
          >
            30 Days
          </Button>
          <Button
            variant={days === 90 ? "default" : "outline"}
            size="sm"
            onClick={() => setDays(90)}
            data-testid="button-90-days"
            disabled={isFetching}
          >
            90 Days
          </Button>

          {/* CSV export for the full horizon */}
          <Button
            variant="outline"
            size="sm"
            onClick={downloadCsv}
            data-testid="button-download-csv"
            className="ml-2"
            disabled={(transferData?.recommendations?.length ?? 0) === 0}
            title="Download CSV for the selected horizon"
          >
            <Download className="w-4 h-4 mr-2" />
            CSV
          </Button>
        </div>
      </div>

      {(transferData?.recommendations?.length ?? 0) === 0 ? (
        <EmptyState
          icon={ArrowRightLeft}
          title="No transfers needed"
          description="Your forecast looks good! No transfer recommendations for the selected period."
        />
      ) : (
        <>
          <Card className="border-primary/50 bg-primary/5">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-primary" />
                <CardTitle className="text-base">How It Works</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                We scan the forecast for projected negatives and recommend transfers from accounts with
                positive balances. Review these suggestions and execute the moves in your banking app.
              </p>
            </CardContent>
          </Card>

          <div className="space-y-6">
            {Object.entries(groupedByDate).map(([date, transfers]) => {
              const totalAmount = transfers.reduce((sum, t) => sum + t.amount, 0);

              return (
                <div key={date} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">
                      {new Date(date).toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </h3>

                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {transfers.length} transfer{transfers.length > 1 ? "s" : ""}
                      </Badge>
                      <Badge variant="secondary" className="font-mono">
                        Total ${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </Badge>

                      {/* Copy that day's instructions */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyDay(date, transfers)}
                        data-testid={`button-copy-${date}`}
                        title="Copy instructions for this day"
                      >
                        <Clipboard className="w-4 h-4 mr-2" />
                        Copy
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {transfers.map((transfer, idx) => (
                      <Card key={idx} className="hover-elevate" data-testid={`transfer-${date}-${idx}`}>
                        <CardContent className="flex items-center justify-between p-6">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="p-3 rounded-md bg-chart-4/10">
                              <ArrowRightLeft className="w-5 h-5 text-chart-4" />
                            </div>
                            <div className="flex items-center gap-3 flex-1">
                              <div className="min-w-0 flex-1">
                                <div className="font-medium truncate">
                                  {getAccountName(transfer.from_account_id)}
                                </div>
                                <div className="text-xs text-muted-foreground">Source</div>
                              </div>
                              <ArrowRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="font-medium truncate">
                                  {getAccountName(transfer.to_account_id)}
                                </div>
                                <div className="text-xs text-muted-foreground">Destination</div>
                              </div>
                            </div>
                          </div>
                          <div className="text-2xl font-bold font-mono text-chart-4 ml-4">
                            ${transfer.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
