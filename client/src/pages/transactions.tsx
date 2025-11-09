import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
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
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type Transaction, type InsertTransaction, insertTransactionSchema, transactionTypes, transactionStatuses, type Account } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Receipt, Plus, Trash2, X, ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface TransactionListResult {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface TransactionSummary {
  count: number;
  total: number;
}

interface TransactionFilters {
  accountIds: number[];
  dateFrom: string;
  dateTo: string;
  types: string[];
  statuses: string[];
  amountMin: string;
  amountMax: string;
  search: string;
  page: number;
  limit: number;
}

export default function Transactions() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  // Parse URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  
  const [filters, setFilters] = useState<TransactionFilters>({
    accountIds: urlParams.getAll('accountIds').map(id => parseInt(id)).filter(id => !isNaN(id)),
    dateFrom: urlParams.get('dateFrom') || '',
    dateTo: urlParams.get('dateTo') || '',
    types: urlParams.getAll('types'),
    statuses: urlParams.getAll('statuses'),
    amountMin: urlParams.get('amountMin') || '',
    amountMax: urlParams.get('amountMax') || '',
    search: urlParams.get('search') || '',
    page: parseInt(urlParams.get('page') || '1'),
    limit: parseInt(urlParams.get('limit') || '50'),
  });

  // Sync filters to URL using wouter navigation
  useEffect(() => {
    const params = new URLSearchParams();
    
    if (filters.accountIds.length > 0) {
      filters.accountIds.forEach(id => params.append('accountIds', id.toString()));
    }
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.set('dateTo', filters.dateTo);
    if (filters.types.length > 0) {
      filters.types.forEach(type => params.append('types', type));
    }
    if (filters.statuses.length > 0) {
      filters.statuses.forEach(status => params.append('statuses', status));
    }
    if (filters.amountMin) params.set('amountMin', filters.amountMin);
    if (filters.amountMax) params.set('amountMax', filters.amountMax);
    if (filters.search) params.set('search', filters.search);
    params.set('page', filters.page.toString());
    params.set('limit', filters.limit.toString());

    const newUrl = params.toString() ? `/transactions?${params.toString()}` : '/transactions';
    const currentPath = window.location.pathname + window.location.search;
    if (currentPath !== newUrl) {
      navigate(newUrl, { replace: true });
    }
  }, [filters, navigate]);

  // Build query string for API
  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    
    if (filters.accountIds.length > 0) {
      filters.accountIds.forEach(id => params.append('accountIds', id.toString()));
    }
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.set('dateTo', filters.dateTo);
    if (filters.types.length > 0) {
      filters.types.forEach(type => params.append('types', type));
    }
    if (filters.statuses.length > 0) {
      filters.statuses.forEach(status => params.append('statuses', status));
    }
    if (filters.amountMin) params.set('amountMin', filters.amountMin);
    if (filters.amountMax) params.set('amountMax', filters.amountMax);
    if (filters.search) params.set('search', filters.search);
    params.set('page', filters.page.toString());
    params.set('limit', filters.limit.toString());

    return params.toString();
  }, [filters]);

  const { data: result, isLoading: transactionsLoading } = useQuery<TransactionListResult>({
    queryKey: [`/api/transactions?${queryString}`],
  });

  const { data: summary } = useQuery<TransactionSummary>({
    queryKey: [`/api/transactions/summary?${queryString}`],
  });

  const { data: accounts } = useQuery<Account[]>({
    queryKey: ['/api/accounts'],
  });

  const form = useForm<InsertTransaction>({
    resolver: zodResolver(insertTransactionSchema),
    defaultValues: {
      accountId: undefined,
      date: new Date().toISOString().split('T')[0],
      amount: "",
      description: "",
      category: "",
      type: "expense",
      status: "posted",
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertTransaction) => apiRequest('POST', '/api/transactions', data),
    onSuccess: () => {
      // Invalidate all transaction queries (with any query params)
      queryClient.invalidateQueries({ 
        predicate: (query) => 
          typeof query.queryKey[0] === 'string' && 
          query.queryKey[0].startsWith('/api/transactions')
      });
      queryClient.invalidateQueries({ queryKey: ['/api/accounts'] });
      toast({
        title: "Transaction added",
        description: "Your transaction has been recorded successfully.",
      });
      form.reset();
      setIsDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create transaction.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest('DELETE', `/api/transactions/${id}`),
    onSuccess: () => {
      // Invalidate all transaction queries (with any query params)
      queryClient.invalidateQueries({ 
        predicate: (query) => 
          typeof query.queryKey[0] === 'string' && 
          query.queryKey[0].startsWith('/api/transactions')
      });
      queryClient.invalidateQueries({ queryKey: ['/api/accounts'] });
      toast({ 
        title: "Transaction deleted", 
        description: "The transaction has been removed." 
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete transaction.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertTransaction) => {
    createMutation.mutate(data);
  };

  function handleDelete(id: number) {
    deleteMutation.mutate(id);
  }

  const getAccountName = (accountId: number) => {
    return accounts?.find(a => a.id === accountId)?.name || `Account #${accountId}`;
  };

  const formatAmount = (amount: string, type: string) => {
    const num = parseFloat(amount);
    const sign = type === 'income' ? '+' : type === 'expense' ? '-' : '';
    return `${sign}$${Math.abs(num).toFixed(2)}`;
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'income': return 'default';
      case 'expense': return 'destructive';
      case 'transfer': return 'secondary';
      case 'adjustment': return 'outline';
      default: return 'secondary';
    }
  };

  const handleClearFilters = () => {
    // Reset all filters to defaults
    const clearedFilters = {
      accountIds: [],
      dateFrom: '',
      dateTo: '',
      types: [],
      statuses: [],
      amountMin: '',
      amountMax: '',
      search: '',
      page: 1,
      limit: 50,
    };
    setFilters(clearedFilters);
    // Explicitly navigate to clear URL params
    navigate('/transactions?page=1&limit=50', { replace: true });
  };

  const toggleAccountFilter = (accountId: number) => {
    setFilters(prev => ({
      ...prev,
      accountIds: prev.accountIds.includes(accountId)
        ? prev.accountIds.filter(id => id !== accountId)
        : [...prev.accountIds, accountId],
      page: 1,
    }));
  };

  const toggleTypeFilter = (type: string) => {
    setFilters(prev => ({
      ...prev,
      types: prev.types.includes(type)
        ? prev.types.filter(t => t !== type)
        : [...prev.types, type],
      page: 1,
    }));
  };

  const toggleStatusFilter = (status: string) => {
    setFilters(prev => ({
      ...prev,
      statuses: prev.statuses.includes(status)
        ? prev.statuses.filter(s => s !== status)
        : [...prev.statuses, status],
      page: 1,
    }));
  };

  const hasActiveFilters = filters.accountIds.length > 0 || 
    filters.dateFrom || filters.dateTo || 
    filters.types.length > 0 || filters.statuses.length > 0 ||
    filters.amountMin || filters.amountMax || filters.search;

  if (transactionsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Transactions</h1>
          <p className="text-muted-foreground">
            Track and manage all your financial transactions.
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setShowFilters(!showFilters)}
            data-testid="button-toggle-filters"
          >
            <Filter className="w-4 h-4 mr-2" />
            {showFilters ? 'Hide' : 'Show'} Filters
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-transaction">
                <Plus className="w-4 h-4 mr-2" />
                Add Transaction
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add Transaction</DialogTitle>
                <DialogDescription>
                  Record a new transaction for your account.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="accountId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Account</FormLabel>
                        <Select 
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          value={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-account">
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
                    name="date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} data-testid="input-date" />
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
                            {...field} 
                            data-testid="input-amount"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Grocery shopping" 
                            {...field} 
                            data-testid="input-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-type">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {transactionTypes.map((type) => (
                              <SelectItem key={type} value={type}>
                                {type.charAt(0).toUpperCase() + type.slice(1)}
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
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category (Optional)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Food, Transportation" 
                            {...field} 
                            value={field.value || ""}
                            data-testid="input-category"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-status">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {transactionStatuses.map((status) => (
                              <SelectItem key={status} value={status}>
                                {status.charAt(0).toUpperCase() + status.slice(1)}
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
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Additional details..."
                            {...field}
                            value={field.value || ""}
                            data-testid="input-notes"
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
                      data-testid="button-submit-transaction"
                    >
                      {createMutation.isPending ? "Adding..." : "Add Transaction"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {showFilters && (
        <Card data-testid="card-filters">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Filters</CardTitle>
              {hasActiveFilters && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleClearFilters}
                  data-testid="button-clear-filters"
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear All
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="grid gap-6">
            {/* Account Filter */}
            <div className="space-y-2">
              <Label>Accounts</Label>
              <div className="grid grid-cols-2 gap-2">
                {accounts?.map((account) => (
                  <div key={account.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`account-${account.id}`}
                      checked={filters.accountIds.includes(account.id)}
                      onCheckedChange={() => toggleAccountFilter(account.id)}
                      data-testid={`checkbox-account-${account.id}`}
                    />
                    <Label
                      htmlFor={`account-${account.id}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {account.name}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateFrom">From Date</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value, page: 1 }))}
                  data-testid="input-date-from"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateTo">To Date</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value, page: 1 }))}
                  data-testid="input-date-to"
                />
              </div>
            </div>

            {/* Type Filter */}
            <div className="space-y-2">
              <Label>Type</Label>
              <div className="flex flex-wrap gap-2">
                {transactionTypes.map((type) => (
                  <div key={type} className="flex items-center space-x-2">
                    <Checkbox
                      id={`type-${type}`}
                      checked={filters.types.includes(type)}
                      onCheckedChange={() => toggleTypeFilter(type)}
                      data-testid={`checkbox-type-${type}`}
                    />
                    <Label
                      htmlFor={`type-${type}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <Label>Status</Label>
              <div className="flex flex-wrap gap-2">
                {transactionStatuses.map((status) => (
                  <div key={status} className="flex items-center space-x-2">
                    <Checkbox
                      id={`status-${status}`}
                      checked={filters.statuses.includes(status)}
                      onCheckedChange={() => toggleStatusFilter(status)}
                      data-testid={`checkbox-status-${status}`}
                    />
                    <Label
                      htmlFor={`status-${status}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Amount Range */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="amountMin">Min Amount</Label>
                <Input
                  id="amountMin"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={filters.amountMin}
                  onChange={(e) => setFilters(prev => ({ ...prev, amountMin: e.target.value, page: 1 }))}
                  data-testid="input-amount-min"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amountMax">Max Amount</Label>
                <Input
                  id="amountMax"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={filters.amountMax}
                  onChange={(e) => setFilters(prev => ({ ...prev, amountMax: e.target.value, page: 1 }))}
                  data-testid="input-amount-max"
                />
              </div>
            </div>

            {/* Text Search */}
            <div className="space-y-2">
              <Label htmlFor="search">Search Description</Label>
              <Input
                id="search"
                type="text"
                placeholder="Search transactions..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))}
                data-testid="input-search"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {!result?.transactions || result.transactions.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={hasActiveFilters ? "No transactions found" : "No transactions yet"}
          description={hasActiveFilters ? "Try adjusting your filters to see more results." : "Start tracking your finances by adding your first transaction."}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Transactions</CardTitle>
            <CardDescription>
              Showing {result.transactions.length} of {result.total} transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.transactions.map((transaction) => (
                  <TableRow key={transaction.id} data-testid={`row-transaction-${transaction.id}`}>
                    <TableCell className="font-medium" data-testid={`text-date-${transaction.id}`}>
                      {format(new Date(transaction.date), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell data-testid={`text-description-${transaction.id}`}>
                      {transaction.description}
                    </TableCell>
                    <TableCell data-testid={`text-account-${transaction.id}`}>
                      {getAccountName(transaction.accountId)}
                    </TableCell>
                    <TableCell data-testid={`text-category-${transaction.id}`}>
                      {transaction.category || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={getTypeColor(transaction.type)}
                        data-testid={`badge-type-${transaction.id}`}
                      >
                        {transaction.type}
                      </Badge>
                    </TableCell>
                    <TableCell data-testid={`badge-status-${transaction.id}`}>
                      <Badge variant="outline">
                        {transaction.status}
                      </Badge>
                    </TableCell>
                    <TableCell 
                      className={`text-right font-semibold ${
                        transaction.type === 'income' ? 'text-green-600 dark:text-green-400' : 
                        transaction.type === 'expense' ? 'text-red-600 dark:text-red-400' : 
                        ''
                      }`}
                      data-testid={`text-amount-${transaction.id}`}
                    >
                      {formatAmount(transaction.amount, transaction.type)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(transaction.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`button-delete-${transaction.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            {/* Summary */}
            <div className="w-full flex items-center justify-between border-t pt-4">
              <div className="text-sm text-muted-foreground">
                <span data-testid="text-summary-count">{summary?.count || 0} transactions</span>
              </div>
              <div className="text-lg font-semibold">
                Total: <span 
                  className={summary && summary.total >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}
                  data-testid="text-summary-total"
                >
                  {summary ? `${summary.total >= 0 ? '+' : ''}$${summary.total.toFixed(2)}` : '$0.00'}
                </span>
              </div>
            </div>

            {/* Pagination */}
            <div className="w-full flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="pageSize" className="text-sm">Per page:</Label>
                <Select
                  value={filters.limit.toString()}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, limit: parseInt(value), page: 1 }))}
                >
                  <SelectTrigger id="pageSize" className="w-20" data-testid="select-page-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={filters.page <= 1}
                  data-testid="button-prev-page"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                <span className="text-sm" data-testid="text-page-info">
                  Page {filters.page} of {result.totalPages || 1}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={filters.page >= (result.totalPages || 1)}
                  data-testid="button-next-page"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
