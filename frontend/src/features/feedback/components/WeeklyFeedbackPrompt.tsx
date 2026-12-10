import React, { useState } from 'react';
import { MessageSquareHeart, Star, X, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Badge } from '@/shared/ui/Badge';
import type { FeedbackCheckInWeek } from '../services/feedbackCadence';

interface WeeklyFeedbackPromptProps {
  week: FeedbackCheckInWeek;
  isSubmitting: boolean;
  onSubmitQuickFeedback: (payload: { rating: number; message: string }) => Promise<void>;
  onDismissForWeek: () => void;
  onOpenFullPage: () => void;
}

export const WeeklyFeedbackPrompt: React.FC<WeeklyFeedbackPromptProps> = ({
  week,
  isSubmitting,
  onSubmitQuickFeedback,
  onDismissForWeek,
  onOpenFullPage,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 3) {
      setError('Please enter a short note (at least 3 characters).');
      return;
    }
    setError(null);
    try {
      await onSubmitQuickFeedback({ rating, message: trimmed });
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save feedback.');
    }
  };

  if (submitted) {
    return (
      <section
        aria-label={`Week ${week} feedback confirmation`}
        className="rounded-2xl border border-success/30 bg-success-subtle px-5 py-4 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[13.5px] font-semibold text-foreground m-0">
              Thanks for your Week {week} feedback!
            </p>
            <p className="text-[12px] text-muted-foreground m-0 mt-0.5">
              You can drop more thoughts anytime from the Feedback page.
            </p>
          </div>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onOpenFullPage}>
          View Feedback
        </Button>
      </section>
    );
  }

  return (
    <section
      aria-label={`Week ${week} feedback check-in`}
      className="rounded-2xl border border-primary/25 bg-card shadow-xs overflow-hidden"
    >
      <div className="flex items-start justify-between gap-4 px-5 py-3.5 border-b border-border-subtle bg-primary-subtle/50">
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-[14.5px] font-semibold text-foreground m-0">
                How is Ujrat working for you this week?
              </h2>
              <Badge variant="primary" size="sm">
                Week {week} of 2 check-in
              </Badge>
            </div>
            <p className="text-[12px] text-muted-foreground m-0 mt-0.5">
              Drop a quick rating and one thing we can improve — takes 15 seconds.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismissForWeek}
          className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-surface-raised transition-colors cursor-pointer shrink-0"
          title={week === 1 ? 'Dismiss for Week 1' : 'Dismiss check-in'}
          aria-label="Dismiss weekly feedback check-in"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Weekly rating">
            {[1, 2, 3, 4, 5].map((value) => {
              const selected = value <= rating;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={rating === value}
                  aria-label={`Rate ${value} out of 5`}
                  onClick={() => setRating(value)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'border-primary/40 bg-primary-subtle text-primary'
                      : 'border-border bg-surface/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Star className={`h-4 w-4 ${selected ? 'fill-current' : ''}`} aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenFullPage}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline cursor-pointer"
          >
            <span>Open full feedback page</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <input
            type="text"
            aria-label="Quick weekly feedback note"
            placeholder="Share a quick thought, bug, or feature idea..."
            maxLength={2000}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (error) setError(null);
            }}
            className="h-9.5 flex-1 rounded-lg bg-background border border-input px-3 text-[13px] text-foreground placeholder:text-muted-foreground/75 focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
          />
          <div className="flex items-center gap-2 shrink-0">
            <Button type="button" variant="ghost" size="sm" onClick={onDismissForWeek}>
              Maybe later
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={isSubmitting}>
              Send Feedback
            </Button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-[12px] font-medium text-destructive m-0">
            {error}
          </p>
        )}
      </form>
    </section>
  );
};
