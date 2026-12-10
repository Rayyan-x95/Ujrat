import { describe, it, expect, vi } from 'vitest';
import { logger } from '@/shared/lib/logger';

describe('logger', () => {
  it('routes warn/error to console (single sink for client logs)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.warn('hello', { a: 1 });
    logger.error('boom');
    expect(warn).toHaveBeenCalledWith('hello', { a: 1 });
    expect(error).toHaveBeenCalledWith('boom');
    warn.mockRestore();
    error.mockRestore();
  });
});
