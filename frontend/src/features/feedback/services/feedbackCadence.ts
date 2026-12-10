const DAY_MS = 86_400_000;
const DISMISSED_KEY_PREFIX = 'ujrat.feedbackDismissed.v1';

export type FeedbackCheckInWeek = 1 | 2;

export interface DismissedFeedbackWeeks {
  week1?: boolean;
  week2?: boolean;
}

export interface FeedbackSubmissionRecord {
  created_at: string;
  prompt_week?: number | null;
}

export interface WeeklyFeedbackCheckInState {
  /** Active onboarding week (1 for days 0-6, 2 for days 7-13), or null after day 14. */
  currentWeek: FeedbackCheckInWeek | null;
  /** Whether the dashboard check-in banner should ask the user right now. */
  shouldPrompt: boolean;
  /** Elapsed full days since account creation (null when start timestamp is unavailable). */
  elapsedDays: number | null;
}

function dismissedStorageKey(profileId: string): string {
  return `${DISMISSED_KEY_PREFIX}:${profileId}`;
}

export function readDismissedFeedbackWeeks(profileId: string): DismissedFeedbackWeeks {
  if (!profileId || typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(dismissedStorageKey(profileId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return {};
    const record = parsed as Record<string, unknown>;
    return {
      week1: record.week1 === true,
      week2: record.week2 === true,
    };
  } catch {
    return {};
  }
}

export function dismissFeedbackWeek(profileId: string, week: FeedbackCheckInWeek): DismissedFeedbackWeeks {
  const existing = readDismissedFeedbackWeeks(profileId);
  const next: DismissedFeedbackWeeks = {
    ...existing,
    ...(week === 1 ? { week1: true } : { week2: true }),
  };
  if (profileId && typeof window !== 'undefined') {
    try {
      localStorage.setItem(dismissedStorageKey(profileId), JSON.stringify(next));
    } catch {
      // storage quota / privacy mode is non-fatal
    }
  }
  return next;
}

/**
 * Determines whether to prompt for weekly feedback on the dashboard during
 * the user's first 2 weeks of usage (once in week 1 [days 0..6], once in week 2 [days 7..13]).
 */
export function getWeeklyFeedbackCheckInState(params: {
  accountCreatedAt: string | null | undefined;
  submissions: readonly FeedbackSubmissionRecord[];
  dismissedWeeks: DismissedFeedbackWeeks;
  now?: Date;
}): WeeklyFeedbackCheckInState {
  const { accountCreatedAt, submissions, dismissedWeeks, now = new Date() } = params;
  if (!accountCreatedAt) {
    return { currentWeek: null, shouldPrompt: false, elapsedDays: null };
  }

  const createdMs = Date.parse(accountCreatedAt);
  if (!Number.isFinite(createdMs)) {
    return { currentWeek: null, shouldPrompt: false, elapsedDays: null };
  }

  const elapsedMs = now.getTime() - createdMs;
  if (elapsedMs < 0) {
    return { currentWeek: null, shouldPrompt: false, elapsedDays: 0 };
  }

  const elapsedDays = Math.floor(elapsedMs / DAY_MS);
  if (elapsedDays >= 14) {
    return { currentWeek: null, shouldPrompt: false, elapsedDays };
  }

  const currentWeek: FeedbackCheckInWeek = elapsedDays < 7 ? 1 : 2;
  const weekStartMs = createdMs + (currentWeek - 1) * 7 * DAY_MS;
  const weekEndMs = createdMs + currentWeek * 7 * DAY_MS;

  const submittedThisWeek = submissions.some((entry) => {
    if (entry.prompt_week === currentWeek) return true;
    const submittedMs = Date.parse(entry.created_at);
    return Number.isFinite(submittedMs) && submittedMs >= weekStartMs && submittedMs < weekEndMs;
  });

  const dismissedThisWeek = currentWeek === 1 ? dismissedWeeks.week1 === true : dismissedWeeks.week2 === true;

  return {
    currentWeek,
    shouldPrompt: !submittedThisWeek && !dismissedThisWeek,
    elapsedDays,
  };
}
