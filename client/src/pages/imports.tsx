import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { type Account } from "@shared/schema";
import { queryClient } from "@/lib/queryClient";
import { Upload, FileText, CheckCircle2, AlertCircle, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface PreviewTransaction {
  date: string;
  description: string;
  amount: string;
  category?: string | null;
  checksum: string;
  rawRow?: any;
}

interface PreviewResponse {
  success: boolean;
  transactions: PreviewTransaction[];
  headers?: string[];
  fileName: string;
  fileSize: number;
  totalRows: number;
}

interface CommitSummary {
  totalRows: number;
  imported: number;
  duplicates: number;
  errors: number;
}

export default function Imports() {
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [commitSummary, setCommitSummary] = useState<CommitSummary | null>(null);

  const { data: accounts, isLoading: accountsLoading } = useQuery<Account[]>({
    queryKey: ['/api/accounts'],
  });

  const previewMutation = useMutation({
    mutationFn: async ({ file, accountId }: { file: File; accountId: number }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('accountId', accountId.toString());

      const response = await fetch('/api/import/preview', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to preview import');
      }

      return response.json();
    },
    onSuccess: (data: PreviewResponse) => {
      setPreviewData(data);
      toast({
        title: "Preview ready",
        description: `Found ${data.totalRows} transactions to import.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Preview failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const commitMutation = useMutation({
    mutationFn: async () => {
      if (!previewData || !selectedAccountId || !selectedFile) {
        throw new Error("Missing required data");
      }

      const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase();
      const format = fileExtension === 'csv' ? 'csv' : fileExtension === 'ofx' ? 'ofx' : 'pdf';

      const response = await fetch('/api/import/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: selectedAccountId,
          fileName: previewData.fileName,
          format,
          sourceInstitution: null,
          transactions: previewData.transactions,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to commit import');
      }

      return response.json();
    },
    onSuccess: (data: { summary: CommitSummary }) => {
      setCommitSummary(data.summary);
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/accounts'] });
      toast({
        title: "Import complete",
        description: `Imported ${data.summary.imported} transactions. ${data.summary.duplicates} duplicates skipped.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Import failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const validTypes = ['.csv', '.ofx', '.pdf'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      
      if (!validTypes.includes(fileExtension)) {
        toast({
          title: "Invalid file type",
          description: "Please select a CSV, OFX, or PDF file.",
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
      setPreviewData(null);
      setCommitSummary(null);
    }
  };

  const handlePreview = () => {
    if (!selectedFile || !selectedAccountId) {
      toast({
        title: "Missing information",
        description: "Please select both a file and an account.",
        variant: "destructive",
      });
      return;
    }

    previewMutation.mutate({ file: selectedFile, accountId: selectedAccountId });
  };

  const handleCommit = () => {
    commitMutation.mutate();
  };

  const handleReset = () => {
    setSelectedFile(null);
    setSelectedAccountId(null);
    setPreviewData(null);
    setCommitSummary(null);
  };

  if (accountsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!accounts || accounts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Accounts Available</CardTitle>
          <CardDescription>
            You need to create at least one account before importing transactions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => window.location.href = '/accounts'} data-testid="button-go-to-accounts">
            Go to Accounts
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Import Transactions</h1>
        <p className="text-muted-foreground">
          Import bank statements in CSV, OFX, or PDF format. Duplicate transactions are automatically detected.
        </p>
      </div>

      {/* File Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle>Select File and Account</CardTitle>
          <CardDescription>
            Choose a statement file and the account to import into.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="account-select">Target Account</Label>
            <Select
              value={selectedAccountId?.toString() || ""}
              onValueChange={(val) => setSelectedAccountId(parseInt(val))}
              disabled={!!previewData}
            >
              <SelectTrigger id="account-select" data-testid="select-import-account">
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id.toString()}>
                    {account.name} ({account.type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="file-input">Statement File</Label>
            <div className="flex items-center gap-4">
              <input
                id="file-input"
                type="file"
                accept=".csv,.ofx,.pdf"
                onChange={handleFileChange}
                disabled={!!previewData}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                data-testid="input-import-file"
              />
              {selectedFile && (
                <Badge variant="secondary" data-testid="badge-selected-file">
                  <FileText className="w-3 h-3 mr-1" />
                  {selectedFile.name}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Supported formats: CSV, OFX, PDF (max 10MB)
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handlePreview}
              disabled={!selectedFile || !selectedAccountId || previewMutation.isPending || !!previewData}
              data-testid="button-preview-import"
            >
              {previewMutation.isPending ? (
                <>Processing...</>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Preview Import
                </>
              )}
            </Button>
            {(previewData || commitSummary) && (
              <Button variant="outline" onClick={handleReset} data-testid="button-reset-import">
                Start New Import
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Preview Table */}
      {previewData && (
        <Card>
          <CardHeader>
            <CardTitle>Preview: {previewData.totalRows} Transactions</CardTitle>
            <CardDescription>
              Review the transactions before importing. Duplicates will be automatically skipped.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Category</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewData.transactions.slice(0, 50).map((txn, idx) => {
                    const amount = parseFloat(txn.amount);
                    return (
                      <TableRow key={idx} data-testid={`row-preview-txn-${idx}`}>
                        <TableCell className="font-mono text-sm">
                          {format(new Date(txn.date), 'MMM dd, yyyy')}
                        </TableCell>
                        <TableCell>{txn.description}</TableCell>
                        <TableCell className={`text-right font-mono ${amount < 0 ? 'text-destructive' : 'text-green-600'}`}>
                          {amount < 0 ? '-' : ''}${Math.abs(amount).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {txn.category && (
                            <Badge variant="outline" data-testid={`badge-category-${idx}`}>
                              {txn.category}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {previewData.totalRows > 50 && (
              <p className="text-sm text-muted-foreground mt-4">
                Showing first 50 of {previewData.totalRows} transactions
              </p>
            )}

            {!commitSummary && (
              <div className="flex gap-2 mt-6">
                <Button
                  onClick={handleCommit}
                  disabled={commitMutation.isPending}
                  data-testid="button-commit-import"
                >
                  {commitMutation.isPending ? (
                    <>Importing...</>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Import {previewData.totalRows} Transactions
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Commit Summary */}
      {commitSummary && (
        <Alert data-testid="alert-import-summary">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p className="font-semibold">Import Summary</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Total</p>
                  <p className="text-lg font-semibold" data-testid="text-summary-total">{commitSummary.totalRows}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Imported</p>
                  <p className="text-lg font-semibold text-green-600" data-testid="text-summary-imported">{commitSummary.imported}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Duplicates</p>
                  <p className="text-lg font-semibold text-yellow-600" data-testid="text-summary-duplicates">{commitSummary.duplicates}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Errors</p>
                  <p className="text-lg font-semibold text-destructive" data-testid="text-summary-errors">{commitSummary.errors}</p>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
