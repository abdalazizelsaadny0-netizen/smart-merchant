import AsyncStorage from '@react-native-async-storage/async-storage';
import { MerchantSettings, SavedProduct, Transaction } from '../types';

const KEYS = {
  TRANSACTIONS: '@smart_merchant_transactions_v1',
  PRODUCTS: '@smart_merchant_products_v1',
  SETTINGS: '@smart_merchant_settings_v1',
};

export function todayDateKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const DEFAULT_SETTINGS: MerchantSettings = {
  shopName: 'متجر النور للتجارة',
  ownerName: 'أحمد',
  phone: '',
  address: 'القاهرة، مصر',
  language: 'ar',
  currency: 'EGP',
  isPro: false,
  proPlan: 'none',
  dailyAiUsed: 0,
  dailyAiBonus: 0,
  lastAiResetDate: todayDateKey(),
  hasSeededDemo: true,
};

function daysAgoIso(days: number, hour = 12): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

export function createDemoTransactions(): Transaction[] {
  return [
    {
      id: 'tx-demo-1001',
      type: 'sale',
      title: 'تيشيرت قطن أوفر سايز',
      partyName: 'أحمد محمود',
      partyPhone: '',
      quantity: 5,
      unitPrice: 320,
      totalAmount: 1600,
      paidAmount: 1600,
      status: 'paid',
      category: 'ملابس',
      notes: 'تسليم فوري',
      createdAt: daysAgoIso(0, 11),
      source: 'manual',
    },
    {
      id: 'tx-demo-1002',
      type: 'sale',
      title: 'ساعة ذكية Pro 8',
      partyName: 'كريم سعيد',
      partyPhone: '',
      quantity: 2,
      unitPrice: 850,
      totalAmount: 1700,
      paidAmount: 850,
      status: 'partial',
      category: 'إلكترونيات',
      notes: 'متبقي النص نهاية الأسبوع',
      createdAt: daysAgoIso(0, 14),
      source: 'ai',
    },
    {
      id: 'tx-demo-1003',
      type: 'expense',
      title: 'حملة إعلانات فيسبوك',
      partyName: 'Meta Ads',
      partyPhone: '',
      quantity: 1,
      unitPrice: 450,
      totalAmount: 450,
      paidAmount: 450,
      status: 'paid',
      category: 'إعلانات وتسويق',
      notes: '',
      createdAt: daysAgoIso(0, 9),
      source: 'manual',
    },
    {
      id: 'tx-demo-1004',
      type: 'sale',
      title: 'طقم هودي شتوي',
      partyName: 'يوسف طارق',
      partyPhone: '',
      quantity: 3,
      unitPrice: 540,
      totalAmount: 1620,
      paidAmount: 0,
      status: 'credit',
      category: 'ملابس',
      notes: 'آجل 7 أيام',
      createdAt: daysAgoIso(1, 16),
      source: 'ai',
    },
    {
      id: 'tx-demo-1005',
      type: 'expense',
      title: 'شراء بضاعة بالجملة',
      partyName: 'مورد الجملة - حسن',
      partyPhone: '',
      quantity: 1,
      unitPrice: 2200,
      totalAmount: 2200,
      paidAmount: 1200,
      status: 'partial',
      category: 'بضاعة وموردين',
      notes: 'متبقي 1000 ج.م للمورد',
      createdAt: daysAgoIso(2, 13),
      source: 'manual',
    },
    {
      id: 'tx-demo-1006',
      type: 'sale',
      title: 'سماعة بلوتوث لاسلكية',
      partyName: 'سارة علي',
      partyPhone: '',
      quantity: 4,
      unitPrice: 410,
      totalAmount: 1640,
      paidAmount: 1640,
      status: 'paid',
      category: 'إلكترونيات',
      notes: '',
      createdAt: daysAgoIso(3, 17),
      source: 'calculator',
    },
    {
      id: 'tx-demo-1007',
      type: 'sale',
      title: 'طلبات أونلاين متنوعة',
      partyName: 'عملاء إنستجرام',
      partyPhone: '',
      quantity: 6,
      unitPrice: 290,
      totalAmount: 1740,
      paidAmount: 1740,
      status: 'paid',
      category: 'أونلاين',
      notes: '',
      createdAt: daysAgoIso(5, 19),
      source: 'manual',
    },
  ];
}

export function createDemoProducts(): SavedProduct[] {
  return [
    {
      id: 'prod-demo-1',
      name: 'هودي شتوي أوفر سايز',
      costPrice: 260,
      shippingCost: 45,
      adCost: 55,
      platformFeePct: 3,
      returnRatePct: 5,
      targetMarginPct: 25,
      recommendedPrice: 537.31,
      netProfitPerUnit: 134.33,
      expectedMonthlyQty: 80,
      createdAt: daysAgoIso(2),
    },
    {
      id: 'prod-demo-2',
      name: 'ساعة ذكية Pro 8',
      costPrice: 480,
      shippingCost: 40,
      adCost: 60,
      platformFeePct: 4,
      returnRatePct: 4,
      targetMarginPct: 24,
      recommendedPrice: 852.94,
      netProfitPerUnit: 204.71,
      expectedMonthlyQty: 40,
      createdAt: daysAgoIso(4),
    },
  ];
}

export async function loadAllData(): Promise<{
  transactions: Transaction[];
  products: SavedProduct[];
  settings: MerchantSettings;
}> {
  try {
    const [txRaw, prodRaw, setRaw] = await Promise.all([
      AsyncStorage.getItem(KEYS.TRANSACTIONS),
      AsyncStorage.getItem(KEYS.PRODUCTS),
      AsyncStorage.getItem(KEYS.SETTINGS),
    ]);

    const today = todayDateKey();
    let settings: MerchantSettings = setRaw ? { ...DEFAULT_SETTINGS, ...JSON.parse(setRaw) } : DEFAULT_SETTINGS;

    // Reset daily AI quota automatically on a new day
    if (settings.lastAiResetDate !== today) {
      settings = {
        ...settings,
        dailyAiUsed: 0,
        dailyAiBonus: 0,
        lastAiResetDate: today,
      };
      await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    }

    const transactions: Transaction[] = txRaw ? JSON.parse(txRaw) : createDemoTransactions();
    const products: SavedProduct[] = prodRaw ? JSON.parse(prodRaw) : createDemoProducts();

    if (!txRaw) {
      await AsyncStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));
    }
    if (!prodRaw) {
      await AsyncStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
    }
    if (!setRaw) {
      await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    }

    return { transactions, products, settings };
  } catch {
    return {
      transactions: createDemoTransactions(),
      products: createDemoProducts(),
      settings: DEFAULT_SETTINGS,
    };
  }
}

export async function saveTransactions(transactions: Transaction[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));
}

export async function saveProducts(products: SavedProduct[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
}

export async function saveSettings(settings: MerchantSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function exportTransactionsCsv(transactions: Transaction[]): string {
  const header = 'ID,Date,Type,Title,Party,Phone,Qty,UnitPrice,Total,Paid,Remaining,Status,Category,Source,Notes';
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows = transactions.map((tx) =>
    [
      tx.id,
      new Date(tx.createdAt).toISOString().slice(0, 10),
      tx.type,
      tx.title,
      tx.partyName,
      tx.partyPhone,
      tx.quantity,
      tx.unitPrice,
      tx.totalAmount,
      tx.paidAmount,
      Math.max(0, tx.totalAmount - tx.paidAmount),
      tx.status,
      tx.category,
      tx.source,
      tx.notes,
    ]
      .map(escape)
      .join(',')
  );
  return [header, ...rows].join('\n');
}
