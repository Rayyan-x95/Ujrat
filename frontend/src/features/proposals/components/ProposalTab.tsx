import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '@/shared/ui/Card';
import { CurrencyInput, Input, Textarea } from '@/shared/ui/Input';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { FileEdit, CheckSquare, MessageSquare, DownloadCloud } from 'lucide-react';
import type { Proposal } from '@/shared/types';
import { formatDeadline } from '@/shared/utils/date';

interface ProposalTabProps {
  proposal: Proposal | null;
  projectStatus: string;
  brief?: any | null;
  projectBudget?: number;
  onSave: (data: { pricing: number; scope: string; timeline: string; terms: string; introduction?: string | undefined }, status: 'draft' | 'sent') => Promise<void>;
}

export const ProposalTab: React.FC<ProposalTabProps> = ({
  proposal,
  projectStatus,
  brief,
  projectBudget,
  onSave,
}) => {
  const [pricing, setPricing] = useState<string>('0');
  const [introduction, setIntroduction] = useState<string>('');
  const [scope, setScope] = useState<string>('');
  const [timeline, setTimeline] = useState<string>('');
  const [terms, setTerms] = useState<string>('');
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [loadingSent, setLoadingSent] = useState(false);

  useEffect(() => {
    if (proposal) {
      setPricing(String(proposal.pricing || '0'));
      setIntroduction(proposal.introduction || '');
      setScope(proposal.scope || '');
      setTimeline(proposal.timeline || '');
      setTerms(proposal.terms || '');
    } else if (brief || projectBudget) {
      // Auto-populate from Brief and project metadata if no proposal draft exists yet
      setPricing(String(brief?.budget || projectBudget || '0'));
      const scopeParts: string[] = [];
      if (brief?.description) scopeParts.push(brief.description);
      if (brief?.goals) scopeParts.push(`Key Goals:\n${brief.goals}`);
      if (brief?.references) scopeParts.push(`References & Guidelines:\n${brief.references}`);
      setScope(scopeParts.join('\n\n'));

      if (brief?.deadline) {
        setTimeline(formatDeadline(brief.deadline));
      }
      setTerms('1. Payment: 50% advance upon contract execution, 50% upon final milestone delivery.\n2. Revisions: Includes up to 2 rounds of iterative design feedback.');
    }
  }, [proposal, brief, projectBudget]);

  // Check for unsaved changes
  const isDirty = useMemo(() => {
    if (!proposal) {
      return pricing !== '0' || introduction.trim() !== '' || scope.trim() !== '' || timeline.trim() !== '' || terms.trim() !== '';
    }
    return (
      pricing !== String(proposal.pricing || '0') ||
      introduction !== (proposal.introduction || '') ||
      scope !== (proposal.scope || '') ||
      timeline !== (proposal.timeline || '') ||
      terms !== (proposal.terms || '')
    );
  }, [proposal, pricing, introduction, scope, timeline, terms]);

  const handleImportFromBrief = () => {
    if (brief || projectBudget) {
      setPricing(String(brief?.budget || projectBudget || '0'));
      const scopeParts: string[] = [];
      if (brief?.description) scopeParts.push(brief.description);
      if (brief?.goals) scopeParts.push(`Key Goals:\n${brief.goals}`);
      if (brief?.references) scopeParts.push(`References & Guidelines:\n${brief.references}`);
      setScope(scopeParts.join('\n\n'));
      if (brief?.deadline) {
        setTimeline(formatDeadline(brief.deadline));
      }
    }
  };

  const handleAction = async (status: 'draft' | 'sent') => {
    if (status === 'draft') setLoadingDraft(true);
    else setLoadingSent(true);

    try {
      const budgetNum = Number.parseFloat(pricing) || 0;
      await onSave({ pricing: budgetNum, introduction: introduction.trim() || undefined, scope, timeline, terms }, status);
    } finally {
      setLoadingDraft(false);
      setLoadingSent(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-slide-up">
      <div className="lg:col-span-2 space-y-4">
        {projectStatus === 'archived' ? (
          <Card className="p-6 text-center border-dashed">
            <p className="text-small text-muted-foreground m-0">This project workspace is archived. Proposals are read-only.</p>
          </Card>
        ) : (
          <Card className="p-5.5 space-y-4">
            <div className="border-b border-border-subtle pb-3 flex justify-between items-start flex-wrap gap-2">
              <div>
                <h3 className="text-small font-bold text-foreground m-0 flex items-center gap-2">
                  <FileEdit className="h-4.5 w-4.5 text-primary" />
                  <span>{proposal ? 'Edit proposal' : 'New proposal'}</span>
                  {isDirty && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-warning bg-warning/10 px-2 py-0.5 rounded-full">
                      <span className="h-1.5 w-1.5 rounded-full bg-warning" />
                      Unsaved changes
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-1 m-0">Set the price, describe the work, and agree on timing and revisions.</p>
              </div>
              {brief && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleImportFromBrief}
                  className="text-xs text-primary hover:bg-primary/5"
                  icon={<DownloadCloud className="h-3.5 w-3.5" />}
                  title="Pull latest details from the Project Brief tab"
                >
                  Import from Brief
                </Button>
              )}
            </div>
            <div className="space-y-4">
              <CurrencyInput label="Price (INR)" value={pricing} onChange={e => setPricing(e.target.value)} />
              <Textarea label="Introduction" placeholder="A short opening line shown to the client above the scope." value={introduction} onChange={e => setIntroduction(e.target.value)} rows={2} />
              <Textarea label="Work included" placeholder="Describe the work and files the client will receive." value={scope} onChange={e => setScope(e.target.value)} rows={5} />
              <Input label="Timeline" placeholder="For example, 3 weeks" value={timeline} onChange={e => setTimeline(e.target.value)} />
              <Textarea label="Payment and revision terms" placeholder="For example, 50% upfront and two rounds of revisions." value={terms} onChange={e => setTerms(e.target.value)} rows={3} />
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-4 mt-2 items-center">
              <Button variant="outline" size="sm" onClick={() => handleAction('draft')} loading={loadingDraft}>Save Draft</Button>
              <Button variant="primary" size="sm" onClick={() => handleAction('sent')} loading={loadingSent}>Share with Client</Button>
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        {/* Proposal status tracker */}
        <Card className="p-4.5 space-y-4">
          <h3 className="text-[11px] font-bold text-foreground m-0 flex items-center gap-1.5 select-none">
            <CheckSquare className="h-4 w-4 text-primary" />
            <span>Proposal Status</span>
          </h3>
          {proposal ? (
            <div className="space-y-3.5">
              <div className="flex justify-between items-center text-small">
                <span className="text-muted-foreground font-medium">Status:</span>
                <Badge variant={proposal.status === 'approved' ? 'success' : proposal.status === 'revision_requested' ? 'warning' : 'primary'} size="sm" dot>
                  {proposal.status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </Badge>
              </div>
              {proposal.client_feedback && (
                <div className="border border-warning/20 bg-warning/5 p-3.5 rounded-xl flex flex-col gap-1.5">
                  <span className="text-[11px] text-warning font-bold flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Client Feedback:</span>
                  </span>
                  <p className="text-xs text-foreground leading-normal m-0">{proposal.client_feedback}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground m-0">No proposal shared with client yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
};
