import { describe, it, expect } from 'vitest';
import { normalizeWebhookAmountPaise } from '@/supabase/functions/_shared/payment-amount.ts';

// Behavioral tests for the exact code payment-webhook imports. The amount
// unit branches are the 100x mis-settlement risk: rupees x100, bare integer
// paise, bare decimal rejected, non-INR rejected.
describe('normalizeWebhookAmountPaise', () => {
  it('converts explicit rupees to paise', () => {
    expect(normalizeWebhookAmountPaise({ amount: 1500.5, amount_unit: 'INR' })).toBe(150050);
    expect(normalizeWebhookAmountPaise({ amount: '1500.50', amount_unit: 'rupees' })).toBe(150050);
    expect(normalizeWebhookAmountPaise({ amount_in_rupees: 2000, amount: 999 })).toBe(200000);
    expect(normalizeWebhookAmountPaise({ amount: 10, currency_unit: 'inr' })).toBe(1000);
  });

  it('treats bare integers as paise (documented contract)', () => {
    expect(normalizeWebhookAmountPaise({ amount: 150050 })).toBe(150050);
    expect(normalizeWebhookAmountPaise({ amount: '250000' })).toBe(250000);
  });

  it('rejects bare decimals instead of guessing the unit', () => {
    expect(normalizeWebhookAmountPaise({ amount: 1500.5 })).toBeUndefined();
    expect(normalizeWebhookAmountPaise({ amount: '1500.50' })).toBeUndefined();
  });

  it('rejects non-INR currencies even when the amount is explicit', () => {
    expect(normalizeWebhookAmountPaise({ amount: 100, amount_unit: 'rupees', currency: 'USD' })).toBeUndefined();
    expect(normalizeWebhookAmountPaise({ amount: 10000, currency: 'usd' })).toBeUndefined();
  });

  it('accepts explicit INR currency and rejects non-finite amounts', () => {
    expect(normalizeWebhookAmountPaise({ amount: 500, currency: 'INR' })).toBe(500);
    expect(normalizeWebhookAmountPaise({ amount: 'not-a-number', amount_unit: 'INR' })).toBeUndefined();
    expect(normalizeWebhookAmountPaise({})).toBeUndefined();
  });
});
