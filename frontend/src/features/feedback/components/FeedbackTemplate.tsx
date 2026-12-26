import React, { useState } from 'react';
import { MessageSquareHeart, Star, Sparkles, CheckCircle2, Send } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import { Textarea } from '@/shared/ui/Input';
import { EmptyState, LoadErrorCard, Spinner } from '@/shared/ui/Feedback';
import { useFeedback } from '../hooks/useFeedback';
import { getWeeklyFeedbackCheckInState, readDismissedFeedbackWeeks } from '../services/feedbackCadence';
import type { FeedbackCategory } from '@/shared/types';

interface FeedbackTemplateProps {
  workspaceId: string;
  profileId: string;
  accountCreatedAt?: string | undefined;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', title: string, message?: string) => void;
}

const CATEGORIES: Array<{ value: FeedbackCategory; label: string; hint: string }> = [
  { value: 'feature_request', label: 'Feature Request', hint: 'Something missing or worth adding' },
  { value: 'usability', label: 'Usability & UX', hint: 'Navigation, flows, or speed' },
  { value: 'billing_gst', label: 'GST & Invoicing', hint: 'Tax splits, UPI QR, or GSTR-1' },
  { value: 'bug_report', label: 'Bug Report', hint: 'Something broken or unexpected' },
  { value: 'praise', label: 'What Works Well', hint: 'Anything saving you time' },
  { value: 'other', label: 'Other', hint: 'General thoughts' },
];

const RATING_LABELS: Record<number, string> = {
  1: 'Needs major work',
  2: 'Below expectations',
  3: 'Okay so far',
  4: 'Working well',
  5: 'Love using Ujrat',
};

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label])
);

export const FeedbackTemplate: React.FC<FeedbackTemplateProps> = ({
  workspaceId,
  profileId,
  accountCreatedAt,
  addToast,
}) => {
  const { feedbackList, isLoading, isError, error, refetch, submitFeedback, isSubmitting } = useFeedback(
    workspaceId,
    profileId
  );

  const [rating, setRating] = useState<number>(5);
  const [category, setCategory] = useState<FeedbackCategory>('feature_request');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const checkInState = getWeeklyFeedbackCheckInState({
    accountCreatedAt,
    submissions: feedbackList,
    dismissedWeeks: readDismissedFeedbackWeeks(profileId),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 3) {
      setFormError('Please share at least a few words (minimum 3 characters).');
      return;
    }
    setFormError(null);

    try {
      await submitFeedback({
        rating,
        category,
        message: trimmed,
        prompt_week: checkInState.currentWeek ?? null,
        page_context: '/feedback',
      });
      setMessage('');
      setJustSubmitted(true);
      addToast('success', 'Thank you for your feedback', 'Your note has been saved to our product queue.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save feedback right now.';
      setFormError(msg);
      addToast('error', 'Could not submit feedback', msg);
    }
  };

  return (
    <div className="space-y-6.5 max-w-4xl animate-slide-up">
      <PageHeader
        title="Product Feedback"
        description="Tell us what slows you down, what GST or UPI edge case we can simplify, or what you want built next."
        meta={
          <span className="inline-flex items-center gap-1.5">
            <MessageSquareHeart className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Direct line to the Ujrat team
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Feedback Form */}
        <Card className="lg:col-span-7" padding="lg">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[16px] font-semibold text-foreground m-0">
                  Drop your feedback
                </h2>
                <p className="text-[12.5px] text-muted-foreground m-0 mt-0.5">
                  Every response helps prioritize upcoming Ujrat updates.
                </p>
              </div>
              {checkInState.currentWeek && (
                <Badge variant="primary" size="sm">
                  Week {checkInState.currentWeek} check-in
                </Badge>
              )}
            </div>

            {justSubmitted && (
              <div className="flex items-center gap-2.5 rounded-xl border border-success/25 bg-success-subtle px-3.5 py-2.5 text-[12.5px] text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Received — feel free to drop another note anytime.</span>
              </div>
            )}

            {/* Rating selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-medium text-foreground">
                  Overall experience
                </span>
                <span className="text-[11.5px] font-medium text-primary">
                  {RATING_LABELS[rating]}
                </span>
              </div>
              <div className="flex items-center gap-2" role="radiogroup" aria-label="Experience rating">
                {[1, 2, 3, 4, 5].map((value) => {
                  const selected = value <= rating;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} star${value === 1 ? '' : 's'} — ${RATING_LABELS[value]}`}
                      onClick={() => {
                        setRating(value);
                        setJustSubmitted(false);
                      }}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-primary/40 bg-primary-subtle text-primary shadow-2xs'
                          : 'border-border bg-surface/50 text-muted-foreground hover:border-foreground/20 hover:text-foreground'
                      }`}
                    >
                      <Star
                        className={`h-4.5 w-4.5 ${selected ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category selector */}
            <div className="space-y-2">
              <span className="text-[12.5px] font-medium text-foreground block">
                Topic
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORIES.map((item) => {
                  const active = category === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setCategory(item.value);
                        setJustSubmitted(false);
                      }}
                      aria-pressed={active}
                      className={`rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-primary bg-primary-subtle text-primary'
                          : 'border-border bg-card hover:bg-surface/60 text-foreground'
                      }`}
                    >
                      <span className="block text-[12px] font-semibold leading-tight">
                        {item.label}
                      </span>
                      <span className="block text-[10.5px] text-muted-foreground mt-0.5 leading-snug">
                        {item.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message */}
            <div className="space-y-1.5">
              <Textarea
                label="Your feedback"
                placeholder="Tell us what worked smoothly, what felt confusing, or a feature that would help your workflow..."
                rows={5}
                maxLength={2000}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (formError) setFormError(null);
                  if (justSubmitted) setJustSubmitted(false);
                }}
                {...(formError ? { error: formError } : {})}
                required
              />
              <div className="flex justify-end">
                <span className="text-[11px] font-mono text-muted-foreground">
                  {message.trim().length}/2000
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1 border-t border-border-subtle">
              <span className="text-[11.5px] text-muted-foreground">
                Linked securely to your workspace profile
              </span>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={isSubmitting}
                icon={<Send className="h-3.5 w-3.5" />}
              >
                Submit Feedback
              </Button>
            </div>
          </form>
        </Card>

        {/* Submission History */}
        <Card className="lg:col-span-5" padding="md">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-subtle">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <h2 className="font-display text-[14.5px] font-semibold text-foreground m-0">
                Your Submissions
              </h2>
            </div>
            <span className="text-[11.5px] font-mono text-muted-foreground">
              {feedbackList.length}
            </span>
          </div>

          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Spinner size="md" />
            </div>
          ) : isError ? (
            <div className="pt-4">
              <LoadErrorCard
                title="Could not load feedback history"
                message={error instanceof Error ? error.message : 'Please try again.'}
                onRetry={() => void refetch()}
              />
            </div>
          ) : feedbackList.length === 0 ? (
            <EmptyState
              title="No feedback sent yet"
              description="Share a quick thought on the left — your history will appear here."
            />
          ) : (
            <div className="divide-y divide-border-subtle max-h-[460px] overflow-y-auto mt-1">
              {feedbackList.map((entry) => (
                <article key={entry.id} className="py-3.5 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" size="sm">
                        {CATEGORY_LABELS[entry.category] || entry.category}
                      </Badge>
                      {entry.prompt_week && (
                        <Badge variant="primary" size="sm">
                          Week {entry.prompt_week}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 text-primary" aria-label={`${entry.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3 w-3 ${idx < entry.rating ? 'fill-current' : 'text-border'}`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-[12.5px] text-foreground m-0 leading-relaxed whitespace-pre-wrap break-words">
                    {entry.message}
                  </p>
                  <p className="text-[11px] text-muted-foreground m-0">
                    {new Date(entry.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </article>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default FeedbackTemplate;
