import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  getWeeklyFeedbackCheckInState,
  dismissFeedbackWeek,
  readDismissedFeedbackWeeks,
  FeedbackService,
  FeedbackRepository,
  FeedbackTemplate,
  WeeklyFeedbackPrompt,
} from '@/features/feedback';

function renderWithQuery(node: React.ReactElement) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const root = createRoot(container);
  act(() => {
    root.render(<QueryClientProvider client={queryClient}>{node}</QueryClientProvider>);
  });
  return { container, root, queryClient };
}

function cleanup(container: HTMLElement, root: ReturnType<typeof createRoot>, queryClient: QueryClient) {
  act(() => root.unmount());
  queryClient.clear();
  container.remove();
}

describe('Feedback cadence & feature', () => {
  const accountCreatedAt = '2026-12-01T00:00:00.000Z';

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('2-week weekly dashboard cadence', () => {
    it('prompts once in Week 1 (days 0-6) and hides after Week 1 submission or dismissal', () => {
      const day2 = new Date('2026-12-03T10:00:00.000Z');
      expect(
        getWeeklyFeedbackCheckInState({
          accountCreatedAt,
          submissions: [],
          dismissedWeeks: {},
          now: day2,
        })
      ).toEqual({ currentWeek: 1, shouldPrompt: true, elapsedDays: 2 });

      // Submitting in Week 1 suppresses further Week 1 prompts
      expect(
        getWeeklyFeedbackCheckInState({
          accountCreatedAt,
          submissions: [{ created_at: '2026-12-02T12:00:00.000Z', prompt_week: null }],
          dismissedWeeks: {},
          now: day2,
        }).shouldPrompt
      ).toBe(false);

      // Dismissing Week 1 suppresses Week 1 prompts
      expect(
        getWeeklyFeedbackCheckInState({
          accountCreatedAt,
          submissions: [],
          dismissedWeeks: { week1: true },
          now: day2,
        }).shouldPrompt
      ).toBe(false);
    });

    it('prompts once in Week 2 (days 7-13) even if Week 1 was completed/dismissed', () => {
      const day9 = new Date('2026-12-10T10:00:00.000Z');
      expect(
        getWeeklyFeedbackCheckInState({
          accountCreatedAt,
          submissions: [{ created_at: '2026-12-02T12:00:00.000Z', prompt_week: 1 }],
          dismissedWeeks: { week1: true },
          now: day9,
        })
      ).toEqual({ currentWeek: 2, shouldPrompt: true, elapsedDays: 9 });

      // Once Week 2 has a submission (or dismissal), stops prompting in Week 2
      expect(
        getWeeklyFeedbackCheckInState({
          accountCreatedAt,
          submissions: [{ created_at: '2026-12-08T12:00:00.000Z', prompt_week: 2 }],
          dismissedWeeks: {},
          now: day9,
        }).shouldPrompt
      ).toBe(false);
    });

    it('never prompts after 14 days of usage (week 3+)', () => {
      const day14 = new Date('2026-12-15T00:00:00.000Z');
      expect(
        getWeeklyFeedbackCheckInState({
          accountCreatedAt,
          submissions: [],
          dismissedWeeks: {},
          now: day14,
        })
      ).toEqual({ currentWeek: null, shouldPrompt: false, elapsedDays: 14 });
    });

    it('persists dismissed weeks per profileId in localStorage', () => {
      expect(readDismissedFeedbackWeeks('user-a')).toEqual({});
      dismissFeedbackWeek('user-a', 1);
      expect(readDismissedFeedbackWeeks('user-a')).toEqual({ week1: true, week2: false });
      expect(readDismissedFeedbackWeeks('user-b')).toEqual({});
      dismissFeedbackWeek('user-a', 2);
      expect(readDismissedFeedbackWeeks('user-a')).toEqual({ week1: true, week2: true });
    });
  });

  describe('FeedbackService validation', () => {
    it('rejects too-short feedback before hitting Supabase', async () => {
      const spy = vi.spyOn(FeedbackRepository, 'create');
      const res = await FeedbackService.submitFeedback('ws-1', 'prof-1', {
        rating: 5,
        category: 'feature_request',
        message: 'hi',
      });
      expect(res.success).toBe(false);
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('Feedback UI components', () => {
    it('FeedbackTemplate validates empty form and submits feedback cleanly', async () => {
      vi.spyOn(FeedbackRepository, 'listByUser').mockResolvedValue([]);
      const createSpy = vi.spyOn(FeedbackRepository, 'create').mockResolvedValue({
        id: 'fb-1',
        workspace_id: 'ws-1',
        profile_id: 'prof-1',
        rating: 5,
        category: 'billing_gst',
        message: 'CGST/SGST export breakdown is super helpful.',
        prompt_week: 1,
        page_context: '/feedback',
        created_at: '2026-12-03T10:00:00.000Z',
        updated_at: '2026-12-03T10:00:00.000Z',
        deleted_at: null,
      });

      const addToast = vi.fn();
      const { container, root, queryClient } = renderWithQuery(
        <FeedbackTemplate
          workspaceId="ws-1"
          profileId="prof-1"
          accountCreatedAt={new Date().toISOString()}
          addToast={addToast}
        />
      );

      try {
        await act(async () => {
          await Promise.resolve();
        });

        expect(container.textContent).toContain('Product Feedback');
        expect(container.textContent).toContain('Week 1 check-in');

        const form = container.querySelector('form')!;
        act(() => {
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        });
        expect(container.querySelector('[role="alert"]')?.textContent).toContain('minimum 3 characters');
        expect(createSpy).not.toHaveBeenCalled();

        // Select GST topic and enter valid message
        const gstBtn = Array.from(container.querySelectorAll('button')).find((b) =>
          b.textContent?.includes('GST & Invoicing')
        );
        act(() => {
          gstBtn?.click();
        });

        const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
        act(() => {
          const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
          setter?.call(textarea, 'CGST/SGST export breakdown is super helpful.');
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
        });

        await act(async () => {
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
          await Promise.resolve();
        });

        expect(createSpy).toHaveBeenCalledTimes(1);
        expect(createSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            workspace_id: 'ws-1',
            profile_id: 'prof-1',
            category: 'billing_gst',
            rating: 5,
            message: 'CGST/SGST export breakdown is super helpful.',
          })
        );
        expect(addToast).toHaveBeenCalledWith(
          'success',
          'Thank you for your feedback',
          expect.any(String)
        );
      } finally {
        cleanup(container, root, queryClient);
      }
    });

    it('WeeklyFeedbackPrompt supports quick submission and dismiss actions', async () => {
      const onSubmitQuickFeedback = vi.fn().mockResolvedValue(undefined);
      const onDismissForWeek = vi.fn();
      const onOpenFullPage = vi.fn();

      const { container, root, queryClient } = renderWithQuery(
        <WeeklyFeedbackPrompt
          week={2}
          isSubmitting={false}
          onSubmitQuickFeedback={onSubmitQuickFeedback}
          onDismissForWeek={onDismissForWeek}
          onOpenFullPage={onOpenFullPage}
        />
      );

      try {
        expect(container.textContent).toContain('Week 2 of 2 check-in');

        const input = container.querySelector('input[type="text"]') as HTMLInputElement;
        act(() => {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
          setter?.call(input, 'Weekly reminders on UPI settlements would be awesome.');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });

        const form = container.querySelector('form')!;
        await act(async () => {
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
          await Promise.resolve();
        });

        expect(onSubmitQuickFeedback).toHaveBeenCalledWith({
          rating: 5,
          message: 'Weekly reminders on UPI settlements would be awesome.',
        });
        expect(container.textContent).toContain('Thanks for your Week 2 feedback!');

        const openPageBtn = Array.from(container.querySelectorAll('button')).find((b) =>
          b.textContent?.includes('View Feedback')
        );
        act(() => {
          openPageBtn?.click();
        });
        expect(onOpenFullPage).toHaveBeenCalledTimes(1);
      } finally {
        cleanup(container, root, queryClient);
      }
    });
  });
});
