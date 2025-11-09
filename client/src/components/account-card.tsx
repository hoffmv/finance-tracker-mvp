import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";              // ⬅️ new
import { type Account } from "@shared/schema";
import { Wallet, CreditCard, TrendingDown, TrendingUp, Building2, Trash2 } from "lucide-react"; // ⬅️ new icon

interface AccountCardProps {
  account: Account;
  onClick?: () => void;
  onDelete?: () => void;                                       // ⬅️ new
}

const accountTypeConfig = {
  checking:    { label: "Checking",    icon: Wallet,     color: "bg-chart-1 text-white" },
  savings:     { label: "Savings",     icon: Building2,  color: "bg-chart-2 text-white" },
  credit_card: { label: "Credit Card", icon: CreditCard, color: "bg-chart-3 text-white" },
  loan:        { label: "Loan",        icon: TrendingDown,color: "bg-chart-4 text-white" },
  investment:  { label: "Investment",  icon: TrendingUp, color: "bg-chart-5 text-white" },
};

export function AccountCard({ account, onClick, onDelete }: AccountCardProps) {
  const config = accountTypeConfig[account.type as keyof typeof accountTypeConfig];
  const Icon = config?.icon || Wallet;
  
  // Use computedBalance if available, otherwise fall back to balance
  const displayBalance = (account as any).computedBalance ?? account.balance;
  const isNegative = displayBalance < 0;

  return (
    <Card
      className="hover-elevate cursor-pointer transition-all"
      onClick={onClick}
      data-testid={`account-card-${account.id}`}
    >
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-base font-semibold line-clamp-1">
            {account.name}
          </CardTitle>
          <div className={`p-2 rounded-md ${config?.color || 'bg-primary text-primary-foreground'}`}>
            <Icon className="w-4 h-4" />
          </div>
        </div>

        {/* Delete button (doesn't steal the card click) */}
        {onDelete && (
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            aria-label={`Delete ${account.name}`}
            data-testid={`account-delete-${account.id}`}
            title="Delete account"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        <div>
          <div className={`text-2xl font-bold font-mono ${isNegative ? 'text-destructive' : ''}`}>
            {isNegative ? '-' : ''}${Math.abs(displayBalance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          {account.institution && (
            <div className="text-sm text-muted-foreground mt-1">
              {account.institution}
              {account.numberMasked && ` •••• ${account.numberMasked}`}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="text-xs">
            {config?.label || account.type}
          </Badge>
          {account.interestRateApr > 0 && (
            <span className="text-xs text-muted-foreground">
              {account.interestRateApr}% APR
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
