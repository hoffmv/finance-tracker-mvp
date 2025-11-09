import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Account, type Bill, type InsertBill, insertBillSchema, billFrequencies } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Receipt, Plus, Calendar, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const frequencyLabels = {
  monthly: "Monthly",
  semimonthly: "Semi-monthly",
  quarterly: "Quarterly",
  annual: "Annual",
};

const daySpecHelp = {
  monthly: "Enter day of month (e.g., '15')",
  semimonthly: "Enter two days separated by comma (e.g., '1,15')",
  quarterly: "Enter day of month (e.g., '15')",
  annual: "Enter date as MM-DD (e.g., '12-01')",
};

export default function Bills() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: bills, isLoading: billsLoading } = useQuery<Bill[]>({
    queryKey: ['/api/bills'],
  });

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ['/api/accounts'],
  });

  const form = useForm<InsertBill>({
    resolver: zodResolver(insertBillSchema),
    defaultValues: {
      payee: "",
      amount: 0,
      frequency: "monthly",
      daySpec: "",
      payFromAccountId: undefined,
      debtAccountId: null,
      apr: 0,
    },
  });

  const frequency = form.watch("frequency");

  const createMutation = useMutation({
    mutationFn: (data: InsertBill) => apiRequest('POST', '/api/bills', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bills'] });
      toast({
        title: "Bill created",
        description: "Your bill has been added successfully.",
      });
      form.reset();
      setIsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create bill.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertBill) => {
    createMutation.mutate(data);
  };

  if (billsLoading) {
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

  const getAccountName = (accountId: number | null | undefined) => {
    if (!accountId) return null;
    return accounts?.find(a => a.id === accountId)?.name || `Account #${accountId}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Bills & Debts</h1>
          <p className="text-muted-foreground">
            Track recurring expenses and debt payments with automatic scheduling.
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-bill">
              <Plus className="w-4 h-4 mr-2" />
              Add Bill
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Bill</DialogTitle>
              <DialogDescription>
                Create a recurring bill or debt payment.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="payee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payee Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Electric Company" data-testid="input-payee" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          data-testid="input-bill-amount"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="frequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frequency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-bill-frequency">
                            <SelectValue placeholder="Select frequency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {billFrequencies.map((freq) => (
                            <SelectItem key={freq} value={freq}>
                              {frequencyLabels[freq]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="daySpec"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Day Specification</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={frequency === "annual" ? "12-01" : frequency === "semimonthly" ? "1,15" : "15"}
                          data-testid="input-bill-dayspec"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        {daySpecHelp[frequency]}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="payFromAccountId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pay From Account</FormLabel>
                      <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger data-testid="select-pay-from-account">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {accounts?.map((account) => (
                            <SelectItem key={account.id} value={account.id.toString()}>
                              {account.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="debtAccountId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Debt Account (Optional)</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(val === "none" ? null : parseInt(val))} 
                        value={field.value?.toString() || "none"}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-debt-account">
                            <SelectValue placeholder="None" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {accounts?.filter(a => a.type === 'credit_card' || a.type === 'loan').map((account) => (
                            <SelectItem key={account.id} value={account.id.toString()}>
                              {account.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Link to credit card or loan if this is a debt payment
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="apr"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>APR (%) - Optional</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          data-testid="input-bill-apr"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                    className="flex-1"
                    data-testid="button-cancel"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={createMutation.isPending}
                    data-testid="button-submit-bill"
                  >
                    {createMutation.isPending ? "Creating..." : "Create Bill"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {!bills || bills.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No bills yet"
          description="Add your first bill to track recurring expenses and debt payments automatically."
          actionLabel="Add Bill"
          onAction={() => setIsDialogOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {bills.map((bill) => (
            <Card key={bill.id} className="hover-elevate">
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="p-3 rounded-md bg-chart-3/10">
                    <Receipt className="w-5 h-5 text-chart-3" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate">{bill.payee}</div>
                    <div className="text-sm text-muted-foreground">
                      From {getAccountName(bill.payFromAccountId)}
                      {bill.debtAccountId && ` → ${getAccountName(bill.debtAccountId)}`}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {frequencyLabels[bill.frequency as keyof typeof frequencyLabels]} • {bill.daySpec}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-2xl font-bold font-mono text-chart-3">
                      ${bill.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="flex gap-2 mt-1">
                      <Badge variant="secondary">
                        <Calendar className="w-3 h-3 mr-1" />
                        {frequencyLabels[bill.frequency as keyof typeof frequencyLabels]}
                      </Badge>
                      {bill.apr > 0 && (
                        <Badge variant="outline" className="text-destructive">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          {bill.apr}% APR
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
