import React, { useState } from 'react';
import { usePayments } from '@/features/payments';
import { useConfirmPayment } from '@/features/payments';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Dialog } from '@/shared/ui/Dialog';
import type { ColumnDef } from '@/shared/ui/Table';
import Table from '@/shared/ui/Table';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Check, Search, ChevronLeft, ChevronRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { formatCurrency } from '@/shared/utils/currency';

interface PaymentsTemplateProps {
  workspaceId: string;
  profileId: string;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export const PaymentsTemplate: React.FC<PaymentsTemplateProps> = ({
  workspaceId,
  profileId,
  addToast,
}) => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'failed'>('all');
  const [paymentToConfirm, setPaymentToConfirm] = useState<any | null>(null);

  const { paymentsResult, isLoading, error, refetch } = usePayments(workspaceId, {
    page,
    search,
    filter: {
      status: statusFilter !== 'all' ? statusFilter : undefined,
    },
  });

  const { paymentsResult: pendingCountResult } = usePayments(workspaceId, { page: 1, pageSize: 1, filter: { status: 'pending' } });
  const { paymentsResult: completedCountResult } = usePayments(workspaceId, { page: 1, pageSize: 1, filter: { status: 'completed' } });
  const { paymentsResult: failedCountResult } = usePayments(workspaceId, { page: 1, pageSize: 1, filter: { status: 'failed' } });
  const { paymentsResult: allCountResult } = usePayments(workspaceId, { page: 1, pageSize: 1 });

  const confirmPaymentMutation = useConfirmPayment(workspaceId, profileId, { addToast });

  const data = paymentsResult
    ? {
        list: paymentsResult.data,
        total: paymentsResult.total,
        totalPages: paymentsResult.totalPages,
      }
    : null;

  const handleConfirmReconciliation = async () => {
    if (!paymentToConfirm) return;
    try {
      await confirmPaymentMutation.mutateAsync(paymentToConfirm.invoice_id);
      setPaymentToConfirm(null);
    } catch {
      // Handled in mutation
    }
  };

  const columns: ColumnDef<any>[] = React.useMemo(() => [
    {
      key: 'invoice',
      header: 'Invoice Code',
      render: row => (
        <div className="py-0.5">
          <p className="text-xs font-mono text-primary font-semibold m-0">
            {row.invoices?.invoice_number || '—'}
          </p>
          <p className="text-[11px] text-muted-foreground m-0 mt-0.5">
            Invoice Total: {row.invoices?.total ? formatCurrency(row.invoices.total) : '0'}
          </p>
        </div>
      ),
    },
    {
      key: 'reference',
      header: 'Transaction Reference (UTR)',
      render: row => (
        <span className="font-mono text-xs text-foreground font-medium select-text">
          {row.transaction_reference || '—'}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Payment Value',
      render: row => (
        <span className="font-semibold text-foreground font-mono">
          {row.amount != null ? formatCurrency(row.amount) : '—'}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Submitted Date',
      render: row => (
        <span className="text-muted-foreground">
          {new Date(row.payment_date).toLocaleDateString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Reconciliation',
      align: 'center',
      render: row => (
        <Badge variant={row.status === 'completed' ? 'success' : row.status === 'failed' ? 'destructive' : 'warning'} dot size="sm">
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: row => (
        row.status === 'pending' ? (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setPaymentToConfirm(row)}
            icon={<Check className="h-3 w-3" />}
          >
            Confirm
          </Button>
        ) : row.status === 'completed' ? (
          <span className="text-[11px] text-muted-foreground select-none">Confirmed</span>
        ) : row.status === 'failed' ? (
          <span className="text-[11px] font-medium text-destructive select-none">Failed</span>
        ) : (
          <span className="text-[11px] font-medium text-warning select-none">Pending verification</span>
        )
      ),
    },
  ], []);

  if (error && !isLoading) {
    return (
      <div className="space-y-6.5 animate-slide-up">
        <PageHeader
          title="Payments Ledger"
          description="Payment records could not be loaded."
        />
        <div className="flex flex-col items-center justify-center p-12 border border-border rounded-xl bg-card text-center space-y-4">
          <div className="p-3 bg-destructive/10 rounded-full text-destructive">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-body font-bold text-foreground">Failed to Load Payments</h3>
            <p className="text-small text-muted-foreground max-w-md">
              {error instanceof Error ? error.message : 'An error occurred while fetching your payment records. Please try again.'}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch?.()}>Retry Loading</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6.5 animate-slide-up">
      <PageHeader
        title="Payments Ledger"
        description="Verify and audit client transaction UTR codes to confirm invoice settlement."
      />

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between border-b border-border-subtle pb-4">
        <div className="flex gap-1 p-1 bg-surface rounded-full select-none border border-border">
          {(['all', 'pending', 'completed', 'failed'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => { setStatusFilter(tab); setPage(1); }}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors uppercase cursor-pointer ${
                statusFilter === tab 
                  ? 'bg-card text-foreground shadow-xs' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
              <span className="ml-1.5 tabular-nums opacity-70">
                {tab === 'all' ? (allCountResult?.total ?? '—')
                  : tab === 'pending' ? (pendingCountResult?.total ?? '—')
                  : tab === 'completed' ? (completedCountResult?.total ?? '—')
                  : (failedCountResult?.total ?? '—')}
              </span>
            </button>
          ))}
        </div>
        
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            aria-label="Search UTR reference"
            placeholder="Search UTR reference..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="h-10 w-full rounded-lg bg-background border border-border pl-9 pr-3 text-[13px] focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary placeholder:text-muted-foreground/70 text-foreground transition-all"
          />
        </div>
      </div>

      <Table<any>
        columns={columns}
        data={data?.list || []}
        keyField="id"
        loading={isLoading}
        emptyState={{
          title: "No Payment Records Yet",
          description: "When clients scan dynamic UPI QR codes and submit their 12-digit bank UTR reference, transactions appear here for instant audit and settlement.",
          tips: [
            "Payments route directly to your bank account via UPI with 0% gateway commission.",
            "Confirming a payment record marks the corresponding invoice as Paid.",
            "Client file escrow unlocks automatically upon payment verification."
          ]
        }}
      />

      {data && data.totalPages > 1 && (
        <div className="flex justify-between items-center pt-4 border-t border-border-subtle select-none">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setPage(p => Math.max(1, p - 1))} 
            disabled={page <= 1}
            icon={<ChevronLeft className="h-3.5 w-3.5" />}
          >
            Previous
          </Button>
          <span className="text-small text-muted-foreground font-medium">
            Page {page} of {data.totalPages}
          </span>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} 
            disabled={page >= data.totalPages}
            icon={<ChevronRight className="h-3.5 w-3.5" />}
          >
            Next
          </Button>
        </div>
      )}

      <Dialog
        open={!!paymentToConfirm}
        onClose={() => setPaymentToConfirm(null)}
        title="Reconcile UPI Transaction"
        size="sm"
      >
        <div className="space-y-4 pt-1">
          <div className="p-3.5 border border-border bg-surface rounded-xl space-y-1.5 text-small">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Invoice:</span>
              <span className="font-mono font-semibold text-primary">{paymentToConfirm?.invoices?.invoice_number || '—'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">UTR Number:</span>
              <span className="font-mono font-bold text-foreground">{paymentToConfirm?.transaction_reference}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Amount:</span>
              <span className="font-mono font-bold text-success">{paymentToConfirm?.amount != null ? formatCurrency(paymentToConfirm.amount) : '—'}</span>
            </div>
          </div>
          <p className="text-small text-muted-foreground leading-relaxed">
            Have you verified receipt of this transaction in your banking app? Confirming will mark the invoice as settled.
          </p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setPaymentToConfirm(null)} type="button">
              Cancel
            </Button>
            <Button 
              variant="primary" 
              size="sm" 
              onClick={handleConfirmReconciliation} 
              loading={confirmPaymentMutation.isPending}
              icon={<ShieldCheck className="h-4 w-4" />}
            >
              Verify Settlement
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default PaymentsTemplate;
