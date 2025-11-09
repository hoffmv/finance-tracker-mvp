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
import { type Account, type IncomeRule, type InsertIncomeRule, insertIncomeRuleSchema, incomeFrequencies } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { TrendingUp, Plus, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const frequencyLabels = {
  weekly: "Weekly",
  biweekly: "Bi-weekly",
  semimonthly: "Semi-monthly",
  monthly: "Monthly",
};

const daySpecHelp = {
  weekly: "Enter day of week (e.g., 'fri' for Friday)",
  biweekly: "Enter day of week (e.g., 'fri' for Friday)",
  semimonthly: "Enter two days separated by comma (e.g., '1,15')",
  monthly: "Enter day of month (e.g., '10' for 10th of each month)",
};

export default function Income() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: incomeRules, isLoading: incomeLoading } = useQuery<IncomeRule[]>({
    queryKey: ['/api/income-rules'],
  });

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ['/api/accounts'],
  });

  const form = useForm<InsertIncomeRule>({
    resolver: zodResolver(insertIncomeRuleSchema),
    defaultValues: {
      accountId: undefined,
      amount: 0,
      frequency: "monthly",
      daySpec: "",
    },
  });

  const frequency = form.watch("frequency");

  const createMutation = useMutation({
    mutationFn: (data: InsertIncomeRule) => apiRequest('POST', '/api/income-rules', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/income-rules'] });
      toast({
        title: "Income rule created",
        description: "Your income rule has been added successfully.",
      });
      form.reset();
      setIsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create income rule.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertIncomeRule) => {
    createMutation.mutate(data);
  };

  if (incomeLoading) {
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

  const getAccountName = (accountId: number) => {
    return accounts?.find(a => a.id === accountId)?.name || `Account #${accountId}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Income</h1>
          <p className="text-muted-foreground">
            Manage your recurring income sources and payment schedules.
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-income">
              <Plus className="w-4 h-4 mr-2" />
              Add Income Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Income Rule</DialogTitle>
              <DialogDescription>
                Create a recurring income rule to track regular deposits.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="accountId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deposit Account</FormLabel>
                      <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger data-testid="select-income-account">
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
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          data-testid="input-income-amount"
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
                          <SelectTrigger data-testid="select-income-frequency">
                            <SelectValue placeholder="Select frequency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {incomeFrequencies.map((freq) => (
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
                          placeholder={frequency === "semimonthly" ? "1,15" : frequency === "monthly" ? "10" : "fri"}
                          data-testid="input-income-dayspec"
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
                    data-testid="button-submit-income"
                  >
                    {createMutation.isPending ? "Creating..." : "Create Rule"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {!incomeRules || incomeRules.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No income rules yet"
          description="Add your first income rule to start tracking recurring deposits like salary or freelance payments."
          actionLabel="Add Income Rule"
          onAction={() => setIsDialogOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {incomeRules.map((rule) => (
            <Card key={rule.id} className="hover-elevate">
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4 flex-1">
                  <div className="p-3 rounded-md bg-chart-2/10">
                    <TrendingUp className="w-5 h-5 text-chart-2" />
                  </div>
                  <div>
                    <div className="font-semibold">{getAccountName(rule.accountId)}</div>
                    <div className="text-sm text-muted-foreground">
                      {frequencyLabels[rule.frequency as keyof typeof frequencyLabels]} • {rule.daySpec}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-2xl font-bold font-mono text-chart-2">
                      ${rule.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <Badge variant="secondary" className="mt-1">
                      <Calendar className="w-3 h-3 mr-1" />
                      {frequencyLabels[rule.frequency as keyof typeof frequencyLabels]}
                    </Badge>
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
