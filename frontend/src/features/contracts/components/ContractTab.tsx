import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '@/shared/ui/Card';
import { Textarea } from '@/shared/ui/Input';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Lock, CheckCircle2, ShieldCheck } from 'lucide-react';

interface ContractTabProps {
  contract: any;
  projectStatus: string;
  budget: number;
  projectId?: string;
  onSave: (content: string, status: 'draft' | 'sent', fields?: { payment_schedule?: string | undefined; terms?: string | undefined }) => Promise<void>;
  onViewProposal: () => void;
}

export const ContractTab: React.FC<ContractTabProps> = ({
  contract,
  projectStatus,
  budget,
  projectId,
  onSave,
  onViewProposal,
}: ContractTabProps) => {
  const [contractContent, setContractContent] = useState<string>('');
  const [paymentSchedule, setPaymentSchedule] = useState<string>('');
  const [contractTerms, setContractTerms] = useState<string>('');
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [loadingSent, setLoadingSent] = useState(false);

  const defaultContractText = useMemo(() => (
    'PROJECT SERVICES AGREEMENT\n\n' +
    'This agreement is made between the Freelancer and the Client.\n\n' +
    '1. Services: Freelancer will perform design/dev tasks as specified in the scope.\n' +
    '2. Payment: A total payment of \u20B9' + (budget || 0) + ' shall be paid.\n' +
    '3. Intellectual Property: Upon final payment, IP transfers to the Client.'
  ), [budget]);

  const projectIdentifier = projectId || contract?.project_id || contract?.id;

  useEffect(() => {
    if (contract?.introduction != null) {
      setContractContent(contract.introduction);
    } else if (contract?.content != null) {
      setContractContent(contract.content);
    } else {
      setContractContent(defaultContractText);
    }
    setPaymentSchedule(contract?.payment_schedule || '');
    setContractTerms(contract?.terms || '');
  }, [projectIdentifier, contract?.id, contract?.introduction, contract?.content, contract?.payment_schedule, contract?.terms, defaultContractText]);

  const isDirty = useMemo(() => {
    const saved = contract?.introduction ?? contract?.content ?? defaultContractText;
    return (
      contractContent.trim() !== saved.trim() ||
      paymentSchedule.trim() !== (contract?.payment_schedule || '').trim() ||
      contractTerms.trim() !== (contract?.terms || '').trim()
    );
  }, [contract?.introduction, contract?.content, contract?.payment_schedule, contract?.terms, contractContent, paymentSchedule, contractTerms, defaultContractText]);

  const handleAction = async (status: 'draft' | 'sent') => {
    if (status === 'draft') setLoadingDraft(true);
    else setLoadingSent(true);

    try {
      await onSave(contractContent, status, { payment_schedule: paymentSchedule.trim() || undefined, terms: contractTerms.trim() || undefined });
    } finally {
      setLoadingDraft(false);
      setLoadingSent(false);
    }
  };

  const isContractSigned = projectStatus === 'contract_signed' ||
                           projectStatus === 'advance_paid' ||
                           projectStatus === 'in_progress' ||
                           projectStatus === 'delivered' ||
                           projectStatus === 'invoice_sent' ||
                           projectStatus === 'paid' ||
                           projectStatus === 'completed' ||
                           projectStatus === 'archived';

  // The signature lives on contract_signatures (signature_name/date/ip),
  // joined by ContractRepository.getByProjectId — never on the contract row.
  const signature = contract?.contract_signatures && !Array.isArray(contract.contract_signatures)
    ? contract.contract_signatures
    : contract?.contract_signatures?.[0];
  const signedAt = signature?.signature_date || contract?.signed_at;
  const signerName = signature?.signature_name || contract?.signer_name;
  const signerIp = signature?.ip_address || contract?.signer_ip;

  const isProposalApproved = projectStatus === 'approved' || isContractSigned;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card className="p-6 space-y-4 border border-border rounded-xl">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold m-0">Service agreement</h3>
              {isDirty && !isContractSigned && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-warning bg-warning/10 px-2 py-0.5 rounded-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                  Unsaved terms
                </span>
              )}
            </div>
            {contract?.status === 'draft' && !isContractSigned && (
              <Badge variant="outline" size="sm">Draft</Badge>
            )}
            {contract?.status === 'sent' && (
              <Badge variant="warning" size="sm">Sent to Client</Badge>
            )}
            {isContractSigned && (
              <Badge variant="success" size="sm">Signed &amp; Recorded</Badge>
            )}
          </div>

          <Textarea
            value={contractContent}
            onChange={(e) => setContractContent(e.target.value)}
            disabled={isContractSigned || !isProposalApproved}
            rows={14}
            className="font-mono text-xs leading-relaxed"
            placeholder="Write the terms of service for this project..."
          />

          <Textarea
            label="Payment Schedule"
            value={paymentSchedule}
            onChange={(e) => setPaymentSchedule(e.target.value)}
            disabled={isContractSigned || !isProposalApproved}
            rows={3}
            placeholder="e.g. 50% advance, 50% on delivery"
          />

          <Textarea
            label="Terms & Conditions"
            value={contractTerms}
            onChange={(e) => setContractTerms(e.target.value)}
            disabled={isContractSigned || !isProposalApproved}
            rows={4}
            placeholder="Additional terms shown to the client in the portal"
          />

          <p className="text-[11px] text-muted-foreground m-0">
            Ujrat records electronic acceptance (signer name, UTC timestamp, IP) under Section 10A of the IT Act, 2000. It does not provide Aadhaar eSign, DSC, or stamp duty payment; verify applicable stamp laws independently.
          </p>

          {!isProposalApproved && (
            <div className="p-3 bg-muted border border-border rounded-xl flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>Proposal must be approved by the client before finalizing contract.</span>
              <Button variant="secondary" size="sm" onClick={onViewProposal}>View Proposal</Button>
            </div>
          )}

          {isProposalApproved && !isContractSigned && (
            <div className="flex gap-3 justify-end pt-2">
              <Button
                variant="secondary"
                onClick={() => handleAction('draft')}
                loading={loadingDraft}
              >
                Save Draft
              </Button>
              <Button
                variant="primary"
                onClick={() => handleAction('sent')}
                loading={loadingSent}
              >
                Send Contract to Client
              </Button>
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="p-5 space-y-4 border border-border rounded-xl">
          <h3 className="text-sm font-semibold">Contract Status</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {isContractSigned ? (
                <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
              ) : (
                <Lock className="h-5 w-5 text-muted-foreground shrink-0" />
              )}
              <div>
                <p className="text-xs font-medium m-0">Signature Audit Trail</p>
                <p className="text-[11px] text-muted-foreground m-0">
                  {isContractSigned ? 'Accepted via client portal — trail recorded' : 'Pending client acceptance in the portal'}
                </p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-3 border border-border rounded-xl">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-4 w-4" />
            <h4 className="text-xs font-semibold">Audit & Metadata</h4>
          </div>
          {contract ? (
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Agreement ID</span>
                <span className="font-mono text-[11px] select-all">{contract.id?.slice(0, 8)}...</span>
              </div>
              <div className="flex justify-between">
                <span>Status</span>
                <span className="capitalize text-foreground font-medium">{contract.status}</span>
              </div>
              {signedAt && (
                <div className="flex justify-between">
                  <span>Signed</span>
                  <span className="text-foreground">{new Date(signedAt).toLocaleDateString()}</span>
                </div>
              )}
              {signerName && (
                <div className="flex justify-between">
                  <span>Signed by</span>
                  <span className="text-foreground font-medium">{signerName}</span>
                </div>
              )}
              {signerIp && (
                <div className="flex justify-between">
                  <span>Recorded IP</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded text-foreground">{signerIp}</span>
                    <span className="text-[11px] text-success font-medium">Recorded</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground m-0">No contract agreement drafted yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
};
