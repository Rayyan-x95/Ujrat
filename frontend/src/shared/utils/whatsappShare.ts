import { formatIndianDate } from '@/shared/utils/date';

export interface InvoiceShareParams {
  invoiceNumber: string;
  total: number;
  dueDate?: string | undefined;
  clientPhone?: string | undefined;
  portalUrl?: string | undefined;
}

function buildWaMeUrl(phone: string | undefined, message: string): string {
  const cleanPhone = phone ? phone.replace(/\D/g, '') : '';
  const encoded = encodeURIComponent(message);
  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function generateInvoiceWhatsAppUrl(params: InvoiceShareParams): string {
  const { invoiceNumber, total, dueDate, clientPhone, portalUrl } = params;

  let message = `Hello! Here are the billing details for Invoice *#${invoiceNumber}*:\n\n` +
    `• *Amount Due:* ₹${total.toLocaleString('en-IN')}\n`;

  if (dueDate) {
    message += `• *Due Date:* ${formatIndianDate(dueDate)}\n`;
  }

  if (portalUrl) {
    message += `\nYou can review invoice details and complete zero-fee UPI payment securely here:\n${portalUrl}\n`;
  }

  message += `\nThank you for your business!`;
  return buildWaMeUrl(clientPhone, message);
}
