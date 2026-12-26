import { COMMON_FREELANCE_SAC_CODES } from '@/features/invoices/constants/sacCodes';
import { UTR_REGEX } from '@/features/payments/constants/PaymentConstants';
import { formatCurrency, fromPaise, toPaise } from '@/shared/utils/currency';

export type DemoStage = 0 | 1 | 2;
export type DemoView = DemoStage | 'clients';
export type DemoSupply = 'intra' | 'inter' | 'export';
export type DemoTdsKey = 'NONE' | '194J' | '194J_TECH' | '194C';

export interface DemoScenario {
  id: string;
  client: string;
  initials: string;
  project: string;
  invoiceNo: string;
  portalSlug: string;
  stateLabel: string;
  stateCode: string;
  gstinHint: string;
  amount: number;
  sacCode: string;
  gstRate: number;
  supply: DemoSupply;
  tds: DemoTdsKey;
  deliverableFile: string;
  deliverables: string;
  sampleUtr: string;
}

export interface DemoState {
  scenarioId: string;
  amount: number;
  sacCode: string;
  gstRate: number;
  supply: DemoSupply;
  tds: DemoTdsKey;
  scopeSigned: boolean;
  isPaid: boolean;
  utr: string;
  vpa: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'kaya',
    client: 'Kaya Studio',
    initials: 'KS',
    project: 'Web Design & Retainer',
    invoiceNo: 'UJ-0268',
    portalSlug: 'kaya-demo',
    stateLabel: 'Maharashtra',
    stateCode: '27',
    gstinHint: '27AABCK1234F1Z5',
    amount: 35000,
    sacCode: '998314',
    gstRate: 18,
    supply: 'intra',
    tds: 'NONE',
    deliverableFile: 'brand-kit-v2.zip',
    deliverables: '3 milestones · 2 revision rounds',
    sampleUtr: '423156789012',
  },
  {
    id: 'aarav',
    client: 'Aarav Tech',
    initials: 'AT',
    project: 'Product Consulting Sprint',
    invoiceNo: 'UJ-0269',
    portalSlug: 'aarav-demo',
    stateLabel: 'Karnataka',
    stateCode: '29',
    gstinHint: '29AAACA8821K1Z2',
    amount: 85000,
    sacCode: '998311',
    gstRate: 18,
    supply: 'inter',
    tds: '194J',
    deliverableFile: 'architecture-audit.pdf',
    deliverables: 'Weekly advisory · 4 workshops',
    sampleUtr: '431908765432',
  },
  {
    id: 'nora',
    client: 'Nora Media',
    initials: 'NM',
    project: 'Launch Film Post-Production',
    invoiceNo: 'UJ-0270',
    portalSlug: 'nora-demo',
    stateLabel: 'Export (LUT)',
    stateCode: '96',
    gstinHint: 'Zero-rated foreign supply',
    amount: 120000,
    sacCode: '998439',
    gstRate: 18,
    supply: 'export',
    tds: 'NONE',
    deliverableFile: 'launch-film-masters.zip',
    deliverables: '3 cutdowns · 4K master export',
    sampleUtr: '440123987654',
  },
  {
    id: 'rhea',
    client: 'Rhea Design',
    initials: 'RD',
    project: 'Mobile UI/UX Design System',
    invoiceNo: 'UJ-0271',
    portalSlug: 'rhea-demo',
    stateLabel: 'Maharashtra',
    stateCode: '27',
    gstinHint: '27AADCR4512P1Z8',
    amount: 52000,
    sacCode: '998361',
    gstRate: 18,
    supply: 'intra',
    tds: '194J_TECH',
    deliverableFile: 'ui-tokens-handoff.fig',
    deliverables: '40 components · prototype link',
    sampleUtr: '451234567890',
  },
];

export const DEMO_SAC_PRESETS = COMMON_FREELANCE_SAC_CODES.slice(0, 5);
export const DEMO_GST_RATES = [0, 5, 12, 18, 28] as const;

export const DEMO_TDS_OPTIONS: { key: DemoTdsKey; label: string; rate: number }[] = [
  { key: 'NONE', label: 'No TDS', rate: 0 },
  { key: '194J', label: '194J · 10%', rate: 10 },
  { key: '194J_TECH', label: '194J (Tech) · 2%', rate: 2 },
  { key: '194C', label: '194C · 1%', rate: 1 },
];

export const DEFAULT_DEMO_VPA = 'example@upi';
export const ZOOM_LEVELS = [0.8, 0.9, 1] as const;
const GATEWAY_FEE_RATE = 0.024;

export function getDemoScenario(id: string): DemoScenario {
  return DEMO_SCENARIOS.find((s) => s.id === id) ?? DEMO_SCENARIOS[0]!;
}

export function createDemoStateFromScenario(
  scenario: DemoScenario,
  overrides: Partial<DemoState> = {},
): DemoState {
  return {
    scenarioId: scenario.id,
    amount: scenario.amount,
    sacCode: scenario.sacCode,
    gstRate: scenario.gstRate,
    supply: scenario.supply,
    tds: scenario.tds,
    scopeSigned: true,
    isPaid: false,
    utr: '',
    vpa: DEFAULT_DEMO_VPA,
    ...overrides,
  };
}

export interface DemoCalculation {
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGst: number;
  grandTotal: number;
  tdsRate: number;
  tdsAmount: number;
  netReceivable: number;
  gatewayFeeSaved: number;
  effectiveRate: number;
}

export function calculateDemoInvoice(state: DemoState): DemoCalculation {
  const safeAmount = Math.max(0, Math.min(9999999, Math.round(Number(state.amount) || 0)));
  const taxablePaise = toPaise(safeAmount);
  const effectiveRate = state.supply === 'export' ? 0 : state.gstRate;

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (effectiveRate > 0) {
    if (state.supply === 'intra') {
      cgstPaise = Math.round(taxablePaise * (effectiveRate / 2 / 100));
      sgstPaise = Math.round(taxablePaise * (effectiveRate / 2 / 100));
    } else {
      igstPaise = Math.round(taxablePaise * (effectiveRate / 100));
    }
  }

  const totalGstPaise = cgstPaise + sgstPaise + igstPaise;
  const grandTotalPaise = taxablePaise + totalGstPaise;

  const tdsOption = DEMO_TDS_OPTIONS.find((opt) => opt.key === state.tds);
  const tdsRate = state.supply === 'export' ? 0 : (tdsOption?.rate ?? 0);
  const tdsPaise = tdsRate > 0 ? Math.round(taxablePaise * (tdsRate / 100)) : 0;
  const netReceivablePaise = Math.max(0, grandTotalPaise - tdsPaise);
  const gatewayFeeSavedPaise = Math.round(netReceivablePaise * GATEWAY_FEE_RATE);

  return {
    taxable: fromPaise(taxablePaise),
    cgst: fromPaise(cgstPaise),
    sgst: fromPaise(sgstPaise),
    igst: fromPaise(igstPaise),
    totalGst: fromPaise(totalGstPaise),
    grandTotal: fromPaise(grandTotalPaise),
    tdsRate,
    tdsAmount: fromPaise(tdsPaise),
    netReceivable: fromPaise(netReceivablePaise),
    gatewayFeeSaved: fromPaise(gatewayFeeSavedPaise),
    effectiveRate,
  };
}

export function formatINRCompact(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  if (!isWhole) return formatCurrency(amount, 'INR');
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isValidDemoVpa(vpa: string): boolean {
  return /^[\w.-]+@[\w.-]+$/.test(vpa.trim());
}

export function buildDemoUpiUri(state: DemoState, scenario: DemoScenario, netReceivable: number): string {
  const vpa = isValidDemoVpa(state.vpa) ? state.vpa.trim() : DEFAULT_DEMO_VPA;
  const amount = Math.max(1, netReceivable).toFixed(2);
  const query = new URLSearchParams({
    pa: vpa,
    pn: 'Ujrat Demo Studio',
    am: amount,
    cu: 'INR',
    tr: `DEMO-${scenario.invoiceNo}`,
    tn: `Preview ${scenario.invoiceNo}`,
  }).toString();
  return `upi://pay?${query}`;
}

export function isValidDemoUtr(utr: string): boolean {
  return UTR_REGEX.test(utr.trim());
}

function csvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildDemoGstr1Csv(
  scenario: DemoScenario,
  state: DemoState,
  calc: DemoCalculation,
): string {
  const headers = [
    'Invoice Number',
    'Client',
    'Place Of Supply',
    'SAC',
    'Taxable Value',
    'Rate',
    'CGST',
    'SGST',
    'IGST',
    'Invoice Total',
    'TDS',
    'Net Receivable',
  ];
  const supplyLabel =
    state.supply === 'export'
      ? '96-Export (LUT)'
      : state.supply === 'inter'
        ? `${scenario.stateCode === '27' ? '29' : scenario.stateCode}-Interstate`
        : `${scenario.stateCode === '96' ? '27' : scenario.stateCode}-Intrastate`;

  const row = [
    scenario.invoiceNo,
    scenario.client,
    supplyLabel,
    state.sacCode,
    calc.taxable.toFixed(2),
    `${calc.effectiveRate}%`,
    calc.cgst.toFixed(2),
    calc.sgst.toFixed(2),
    calc.igst.toFixed(2),
    calc.grandTotal.toFixed(2),
    calc.tdsAmount.toFixed(2),
    calc.netReceivable.toFixed(2),
  ];
  return `${headers.map(csvCell).join(',')}\n${row.map(csvCell).join(',')}`;
}
