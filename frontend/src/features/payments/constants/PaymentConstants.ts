/**
 * Ujrat Payment System - Constants & UPI App Launcher Schemes
 */

// The UTR rule lives in shared validation (one source, mirrored by the DB
// RPCs); re-exported here so payment-feature callers keep one import path.
export { UTR_REGEX } from '@/shared/validation/schemas';

export interface UPIAppConfig {
  id: string;
  name: string;
  schemePrefix: string;
}

export const SUPPORTED_UPI_APPS: UPIAppConfig[] = [
  {
    id: 'gpay',
    name: 'Google Pay',
    schemePrefix: 'tez://upi/pay?',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    schemePrefix: 'phonepe://pay?',
  },
  {
    id: 'paytm',
    name: 'Paytm',
    schemePrefix: 'paytmmp://pay?',
  },
  {
    id: 'bhim',
    name: 'BHIM UPI',
    schemePrefix: 'in.org.npci.upiapp://pay?',
  },
  {
    id: 'cred',
    name: 'CRED Pay',
    schemePrefix: 'cred://pay?',
  },
  {
    id: 'amazonpay',
    name: 'Amazon Pay',
    schemePrefix: 'amazonpay://pay?',
  },
];
