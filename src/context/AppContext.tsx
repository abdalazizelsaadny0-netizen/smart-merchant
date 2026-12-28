import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CurrencyCode,
  Language,
  MerchantSettings,
  SavedProduct,
  TabKey,
  Transaction,
  TransactionType,
} from '../types';
import { STRINGS, TranslationSet } from '../i18n';
import {
  createDemoProducts,
  createDemoTransactions,
  DEFAULT_SETTINGS,
  loadAllData,
  saveProducts,
  saveSettings,
  saveTransactions,
  todayDateKey,
} from '../services/storage';
import { getRemainingAiQuota, MONETIZATION_CONFIG } from '../services/monetization';

interface AppContextValue {
  ready: boolean;
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  transactions: Transaction[];
  products: SavedProduct[];
  settings: MerchantSettings;
  lang: Language;
  isRtl: boolean;
  t: TranslationSet;
  remainingAiQuota: number;

  // Modals
  txModalVisible: boolean;
  txModalInitialType: TransactionType;
  editingTx: Transaction | null;
  openNewTransactionModal: (type: TransactionType) => void;
  openEditTransactionModal: (tx: Transaction) => void;
  closeTransactionModal: () => void;

  invoiceTx: Transaction | null;
  openInvoiceModal: (tx: Transaction) => void;
  closeInvoiceModal: () => void;

  paywallVisible: boolean;
  openPaywall: () => void;
  closePaywall: () => void;

  // Mutations
  addTransaction: (data: Omit<Transaction, 'id' | 'createdAt'>) => Promise<Transaction>;
  updateTransaction: (tx: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  markTransactionPaid: (id: string) => Promise<void>;

  addProduct: (data: Omit<SavedProduct, 'id' | 'createdAt'>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  updateSettings: (partial: Partial<MerchantSettings>) => Promise<void>;
  setLanguage: (lang: Language) => Promise<void>;
  setCurrency: (currency: CurrencyCode) => Promise<void>;

  consumeAiUse: () => Promise<boolean>;
  grantRewardedAdBonus: () => Promise<void>;
  activateProDemo: (plan: 'monthly' | 'annual') => Promise<void>;
  deactivateProDemo: () => Promise<void>;

  loadDemoData: () => Promise<void>;
  clearAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [settings, setSettings] = useState<MerchantSettings>(DEFAULT_SETTINGS);

  const [txModalVisible, setTxModalVisible] = useState(false);
  const [txModalInitialType, setTxModalInitialType] = useState<TransactionType>('sale');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [invoiceTx, setInvoiceTx] = useState<Transaction | null>(null);
  const [paywallVisible, setPaywallVisible] = useState(false);

  useEffect(() => {
    (async () => {
      const data = await loadAllData();
      setTransactions(data.transactions);
      setProducts(data.products);
      setSettings(data.settings);
      setReady(true);
    })();
  }, []);

  const lang = settings.language;
  const isRtl = lang === 'ar';
  const t = useMemo(() => STRINGS[lang], [lang]);
  const remainingAiQuota = useMemo(
    () => getRemainingAiQuota(settings.dailyAiUsed, settings.dailyAiBonus, settings.isPro),
    [settings.dailyAiUsed, settings.dailyAiBonus, settings.isPro]
  );

  const persistSettings = useCallback(async (next: MerchantSettings) => {
    setSettings(next);
    await saveSettings(next);
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<MerchantSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        void saveSettings(next);
        return next;
      });
    },
    []
  );

  const setLanguage = useCallback(async (nextLang: Language) => {
    await updateSettings({ language: nextLang });
  }, [updateSettings]);

  const setCurrency = useCallback(async (currency: CurrencyCode) => {
    await updateSettings({ currency });
  }, [updateSettings]);

  const addTransaction = useCallback(async (data: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...data,
      id: makeId('tx'),
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => {
      const next = [newTx, ...prev];
      void saveTransactions(next);
      return next;
    });
    return newTx;
  }, []);

  const updateTransaction = useCallback(async (tx: Transaction) => {
    setTransactions((prev) => {
      const next = prev.map((item) => (item.id === tx.id ? tx : item));
      void saveTransactions(next);
      return next;
    });
  }, []);

  const deleteTransaction = useCallback(async (id: string) => {
    setTransactions((prev) => {
      const next = prev.filter((item) => item.id !== id);
      void saveTransactions(next);
      return next;
    });
  }, []);

  const markTransactionPaid = useCallback(async (id: string) => {
    setTransactions((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, paidAmount: item.totalAmount, status: 'paid' as const } : item
      );
      void saveTransactions(next);
      return next;
    });
  }, []);

  const addProduct = useCallback(async (data: Omit<SavedProduct, 'id' | 'createdAt'>) => {
    const prod: SavedProduct = {
      ...data,
      id: makeId('prod'),
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => {
      const next = [prod, ...prev];
      void saveProducts(next);
      return next;
    });
  }, []);

  const deleteProduct = useCallback(async (id: string) => {
    setProducts((prev) => {
      const next = prev.filter((item) => item.id !== id);
      void saveProducts(next);
      return next;
    });
  }, []);

  const consumeAiUse = useCallback(async () => {
    if (settings.isPro) return true;
    const today = todayDateKey();
    const used = settings.lastAiResetDate === today ? settings.dailyAiUsed : 0;
    const rawBonus = settings.lastAiResetDate === today ? settings.dailyAiBonus : 0;
    const effectiveBonus = MONETIZATION_CONFIG.rewardedAdsEnabled ? rawBonus : 0;
    if (used >= MONETIZATION_CONFIG.freeDailyAiLimit + effectiveBonus) {
      return false;
    }
    const next: MerchantSettings = {
      ...settings,
      dailyAiUsed: used + 1,
      dailyAiBonus: effectiveBonus,
      lastAiResetDate: today,
    };
    await persistSettings(next);
    return true;
  }, [settings, persistSettings]);

  const grantRewardedAdBonus = useCallback(async () => {
    if (!MONETIZATION_CONFIG.rewardedAdsEnabled) return;
    const today = todayDateKey();
    const bonus = settings.lastAiResetDate === today ? settings.dailyAiBonus : 0;
    const used = settings.lastAiResetDate === today ? settings.dailyAiUsed : 0;
    await persistSettings({
      ...settings,
      dailyAiUsed: used,
      dailyAiBonus: bonus + MONETIZATION_CONFIG.rewardedAdAiBonus,
      lastAiResetDate: today,
    });
  }, [settings, persistSettings]);

  const activateProDemo = useCallback(
    async (plan: 'monthly' | 'annual') => {
      await updateSettings({ isPro: true, proPlan: plan });
    },
    [updateSettings]
  );

  const deactivateProDemo = useCallback(async () => {
    await updateSettings({ isPro: false, proPlan: 'none' });
  }, [updateSettings]);

  const loadDemoData = useCallback(async () => {
    const tx = createDemoTransactions();
    const prod = createDemoProducts();
    setTransactions(tx);
    setProducts(prod);
    await Promise.all([saveTransactions(tx), saveProducts(prod)]);
  }, []);

  const clearAllData = useCallback(async () => {
    setTransactions([]);
    setProducts([]);
    await Promise.all([saveTransactions([]), saveProducts([])]);
  }, []);

  const openNewTransactionModal = useCallback((type: TransactionType) => {
    setEditingTx(null);
    setTxModalInitialType(type);
    setTxModalVisible(true);
  }, []);

  const openEditTransactionModal = useCallback((tx: Transaction) => {
    setEditingTx(tx);
    setTxModalInitialType(tx.type);
    setTxModalVisible(true);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setTxModalVisible(false);
    setEditingTx(null);
  }, []);

  const openInvoiceModal = useCallback((tx: Transaction) => {
    setInvoiceTx(tx);
  }, []);

  const closeInvoiceModal = useCallback(() => {
    setInvoiceTx(null);
  }, []);

  const openPaywall = useCallback(() => setPaywallVisible(true), []);
  const closePaywall = useCallback(() => setPaywallVisible(false), []);

  return (
    <AppContext.Provider
      value={{
        ready,
        activeTab,
        setActiveTab,
        transactions,
        products,
        settings,
        lang,
        isRtl,
        t,
        remainingAiQuota,
        txModalVisible,
        txModalInitialType,
        editingTx,
        openNewTransactionModal,
        openEditTransactionModal,
        closeTransactionModal,
        invoiceTx,
        openInvoiceModal,
        closeInvoiceModal,
        paywallVisible,
        openPaywall,
        closePaywall,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        markTransactionPaid,
        addProduct,
        deleteProduct,
        updateSettings,
        setLanguage,
        setCurrency,
        consumeAiUse,
        grantRewardedAdBonus,
        activateProDemo,
        deactivateProDemo,
        loadDemoData,
        clearAllData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
