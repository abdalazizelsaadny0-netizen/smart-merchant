export type Language = 'ar' | 'en';

export type CurrencyCode = 'EGP' | 'SAR' | 'AED' | 'KWD' | 'USD' | 'EUR';

export type TabKey = 'dashboard' | 'ledger' | 'ai' | 'pricing' | 'settings';

export type TransactionType = 'sale' | 'expense';

export type PaymentStatus = 'paid' | 'partial' | 'credit';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  partyName: string;
  partyPhone: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paidAmount: number;
  status: PaymentStatus;
  category: string;
  notes: string;
  createdAt: string; // ISO string
  source: 'manual' | 'ai' | 'calculator';
}

export interface SavedProduct {
  id: string;
  name: string;
  costPrice: number;
  shippingCost: number;
  adCost: number;
  platformFeePct: number;
  returnRatePct: number;
  targetMarginPct: number;
  recommendedPrice: number;
  netProfitPerUnit: number;
  expectedMonthlyQty: number;
  createdAt: string;
}

export interface MerchantSettings {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  language: Language;
  currency: CurrencyCode;
  isPro: boolean;
  proPlan: 'none' | 'monthly' | 'annual';
  dailyAiUsed: number;
  dailyAiBonus: number;
  lastAiResetDate: string; // YYYY-MM-DD
  hasSeededDemo: boolean;
}

export interface ParsedAIEntry {
  type: TransactionType;
  title: string;
  partyName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paidAmount: number;
  status: PaymentStatus;
  category: string;
  confidence: 'high' | 'medium';
  rawInput: string;
  engine: 'local' | 'cloud';
}
