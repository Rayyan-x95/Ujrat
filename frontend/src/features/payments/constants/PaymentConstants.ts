/**
 * Ujrat Payment System - Constants & UPI App Launcher Schemes
 */

export const UTR_REGEX = /^\d{12}$/;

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
