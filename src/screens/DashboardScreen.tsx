import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Colors, Radii, Shadows } from '../theme';
import { formatMoney } from '../i18n';
import { AdBanner } from '../components/AdBanner';

function isSameLocalDay(iso: string, ref: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  );
}

export const DashboardScreen: React.FC = () => {
  const {
    transactions,
    settings,
    lang,
    isRtl,
    t,
    setActiveTab,
    openNewTransactionModal,
    openInvoiceModal,
    openPaywall,
    setLanguage,
  } = useApp();

  const alignText = isRtl ? 'right' : 'left';
  const rowDir = isRtl ? 'row-reverse' : 'row';

  const stats = useMemo(() => {
    const today = new Date();
    let salesToday = 0;
    let expensesToday = 0;
    let allSales = 0;
    let allExpenses = 0;
    let receivables = 0;
    let payables = 0;

    for (const tx of transactions) {
      const rem = Math.max(0, tx.totalAmount - tx.paidAmount);
      if (tx.type === 'sale') {
        allSales += tx.totalAmount;
        receivables += rem;
        if (isSameLocalDay(tx.createdAt, today)) salesToday += tx.totalAmount;
      } else {
        allExpenses += tx.totalAmount;
        payables += rem;
        if (isSameLocalDay(tx.createdAt, today)) expensesToday += tx.totalAmount;
      }
    }

    // Build 7-day chart series with unambiguous short weekday labels
    const AR_DAYS = ['حد', 'إثن', 'ثلث', 'أرب', 'خم', 'جمع', 'سبت'];
    const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const days: { label: string; sales: number; expenses: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      let s = 0;
      let e = 0;
      for (const tx of transactions) {
        if (isSameLocalDay(tx.createdAt, d)) {
          if (tx.type === 'sale') s += tx.totalAmount;
          else e += tx.totalAmount;
        }
      }
      const label = lang === 'ar' ? AR_DAYS[d.getDay()] : EN_DAYS[d.getDay()];
      days.push({ label, sales: s, expenses: e });
    }
    const maxBar = Math.max(100, ...days.map((d) => Math.max(d.sales, d.expenses)));

    return {
      salesToday,
      expensesToday,
      netProfitToday: salesToday - expensesToday,
      allTimeProfit: allSales - allExpenses,
      receivables,
      payables,
      days,
      maxBar,
    };
  }, [transactions, lang]);

  const recent = transactions.slice(0, 4);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header */}
      <View style={[styles.header, { flexDirection: rowDir }]}>
        <View style={{ alignItems: isRtl ? 'flex-end' : 'flex-start', flex: 1 }}>
          <Text style={styles.greeting}>{t.dashboard.greeting}</Text>
          <Text style={styles.shopName} numberOfLines={1}>
            {settings.shopName || t.dashboard.defaultShop}
          </Text>
        </View>
        <View style={[styles.headerActions, { flexDirection: rowDir }]}>
          <TouchableOpacity
            style={styles.langPill}
            onPress={() => setLanguage(lang === 'ar' ? 'en' : 'ar')}
            activeOpacity={0.8}
          >
            <Text style={styles.langPillText}>{lang === 'ar' ? 'EN' : 'ع'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.proPill, settings.isPro && styles.proPillActive]}
            onPress={openPaywall}
            activeOpacity={0.85}
          >
            <Ionicons
              name={settings.isPro ? 'diamond' : 'sparkles'}
              size={13}
              color={settings.isPro ? '#FFFFFF' : Colors.proGold}
            />
            <Text style={[styles.proPillText, settings.isPro && { color: '#FFFFFF' }]}>
              {settings.isPro ? t.common.pro : t.dashboard.upgradeBtn}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Hero Profit Card */}
      <View style={styles.heroCard}>
        <View style={[styles.heroTop, { flexDirection: rowDir }]}>
          <Text style={styles.heroLabel}>{t.dashboard.netProfitToday}</Text>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>{settings.currency}</Text>
          </View>
        </View>
        <Text style={[styles.heroAmount, { textAlign: alignText }]}>
          {formatMoney(stats.netProfitToday, settings.currency, lang)}
        </Text>
        <Text style={[styles.heroSub, { textAlign: alignText }]}>
          {t.dashboard.allTimeProfit}: {formatMoney(stats.allTimeProfit, settings.currency, lang)}
        </Text>

        <View style={[styles.heroSplit, { flexDirection: rowDir }]}>
          <View style={[styles.heroStat, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}>
            <View style={[styles.statLabelRow, { flexDirection: rowDir }]}>
              <Ionicons name="trending-up" size={14} color="#6EE7B7" />
              <Text style={styles.heroStatLabel}>{t.dashboard.salesToday}</Text>
            </View>
            <Text style={styles.heroStatVal}>
              {formatMoney(stats.salesToday, settings.currency, lang)}
            </Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={[styles.heroStat, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}>
            <View style={[styles.statLabelRow, { flexDirection: rowDir }]}>
              <Ionicons name="trending-down" size={14} color="#FDA4AF" />
              <Text style={styles.heroStatLabel}>{t.dashboard.expensesToday}</Text>
            </View>
            <Text style={styles.heroStatVal}>
              {formatMoney(stats.expensesToday, settings.currency, lang)}
            </Text>
          </View>
        </View>
      </View>

      {/* Credit / Debts Strip */}
      <View style={[styles.creditRow, { flexDirection: rowDir }]}>
        <TouchableOpacity
          style={[styles.creditCard, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}
          onPress={() => setActiveTab('ledger')}
          activeOpacity={0.85}
        >
          <View style={[styles.creditIcon, { backgroundColor: Colors.warningLight }]}>
            <Ionicons name="wallet-outline" size={18} color={Colors.warning} />
          </View>
          <Text style={styles.creditLabel}>{t.dashboard.pendingReceivables}</Text>
          <Text style={[styles.creditValue, { color: '#B45309' }]}>
            {formatMoney(stats.receivables, settings.currency, lang)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.creditCard, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}
          onPress={() => setActiveTab('ledger')}
          activeOpacity={0.85}
        >
          <View style={[styles.creditIcon, { backgroundColor: Colors.expenseLight }]}>
            <Ionicons name="card-outline" size={18} color={Colors.expense} />
          </View>
          <Text style={styles.creditLabel}>{t.dashboard.pendingPayables}</Text>
          <Text style={[styles.creditValue, { color: Colors.expense }]}>
            {formatMoney(stats.payables, settings.currency, lang)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <Text style={[styles.sectionTitle, { textAlign: alignText }]}>{t.dashboard.quickActions}</Text>
      <View style={[styles.quickRow, { flexDirection: rowDir }]}>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => openNewTransactionModal('sale')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickIcon, { backgroundColor: Colors.incomeLight }]}>
            <Ionicons name="add-circle" size={22} color={Colors.income} />
          </View>
          <Text style={styles.quickText}>{t.dashboard.newSale}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => openNewTransactionModal('expense')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickIcon, { backgroundColor: Colors.expenseLight }]}>
            <Ionicons name="remove-circle" size={22} color={Colors.expense} />
          </View>
          <Text style={styles.quickText}>{t.dashboard.newExpense}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => setActiveTab('ai')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickIcon, { backgroundColor: Colors.accentLight }]}>
            <Ionicons name="sparkles" size={22} color={Colors.accent} />
          </View>
          <Text style={styles.quickText}>{t.dashboard.aiEntry}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => setActiveTab('pricing')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickIcon, { backgroundColor: Colors.primaryLight }]}>
            <Ionicons name="calculator" size={22} color={Colors.primaryDark} />
          </View>
          <Text style={styles.quickText}>{t.dashboard.priceCalc}</Text>
        </TouchableOpacity>
      </View>

      {/* AdMob Banner Slot (auto-hides for PRO) */}
      <AdBanner />

      {/* 7-Day Trend Chart (pure RN bars) */}
      <View style={styles.card}>
        <View style={[styles.cardHeader, { flexDirection: rowDir }]}>
          <Text style={styles.cardTitle}>{t.dashboard.weeklyPerformance}</Text>
          <View style={[styles.legendRow, { flexDirection: rowDir }]}>
            <View style={[styles.legendItem, { flexDirection: rowDir }]}>
              <View style={[styles.dot, { backgroundColor: Colors.income }]} />
              <Text style={styles.legendText}>{t.dashboard.sales}</Text>
            </View>
            <View style={[styles.legendItem, { flexDirection: rowDir }]}>
              <View style={[styles.dot, { backgroundColor: Colors.expense }]} />
              <Text style={styles.legendText}>{t.dashboard.expenses}</Text>
            </View>
          </View>
        </View>
        <View style={[styles.chartRow, { flexDirection: rowDir }]}>
          {stats.days.map((d, idx) => {
            const sH = Math.max(4, Math.round((d.sales / stats.maxBar) * 76));
            const eH = Math.max(4, Math.round((d.expenses / stats.maxBar) * 76));
            return (
              <View key={idx} style={styles.chartCol}>
                <View style={styles.barsWrap}>
                  <View style={[styles.bar, { height: sH, backgroundColor: d.sales > 0 ? Colors.income : '#E2E8F0' }]} />
                  <View style={[styles.bar, { height: eH, backgroundColor: d.expenses > 0 ? Colors.expense : '#E2E8F0' }]} />
                </View>
                <Text style={styles.chartLabel}>{d.label}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Recent Transactions */}
      <View style={[styles.cardHeader, { flexDirection: rowDir, marginTop: 16, marginBottom: 8 }]}>
        <Text style={styles.sectionTitleInline}>{t.dashboard.recentTransactions}</Text>
        <TouchableOpacity onPress={() => setActiveTab('ledger')}>
          <Text style={styles.seeAll}>{t.dashboard.seeAll}</Text>
        </TouchableOpacity>
      </View>

      {recent.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="receipt-outline" size={34} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>{t.dashboard.emptyTitle}</Text>
          <Text style={styles.emptySub}>{t.dashboard.emptySubtitle}</Text>
        </View>
      ) : (
        <View style={styles.listCard}>
          {recent.map((tx, idx) => {
            const rem = Math.max(0, tx.totalAmount - tx.paidAmount);
            return (
              <TouchableOpacity
                key={tx.id}
                style={[
                  styles.txRow,
                  { flexDirection: rowDir },
                  idx < recent.length - 1 && styles.txBorder,
                ]}
                onPress={() => openInvoiceModal(tx)}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: tx.type === 'sale' ? Colors.incomeLight : Colors.expenseLight },
                  ]}
                >
                  <Ionicons
                    name={tx.type === 'sale' ? 'arrow-up' : 'arrow-down'}
                    size={18}
                    color={tx.type === 'sale' ? Colors.income : Colors.expense}
                  />
                </View>
                <View style={[styles.txBody, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}>
                  <Text style={styles.txTitle} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={styles.txMeta} numberOfLines={1}>
                    {tx.partyName ? `${tx.partyName} • ` : ''}
                    {tx.category}
                  </Text>
                </View>
                <View style={{ alignItems: isRtl ? 'flex-start' : 'flex-end' }}>
                  <Text
                    style={[
                      styles.txAmount,
                      { color: tx.type === 'sale' ? Colors.income : Colors.expense },
                    ]}
                  >
                    {tx.type === 'sale' ? '+' : '-'}
                    {formatMoney(tx.totalAmount, settings.currency, lang)}
                  </Text>
                  {rem > 0 && (
                    <Text style={styles.txDue}>
                      {t.ledger.dueBadge}: {formatMoney(rem, settings.currency, lang)}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* PRO Upgrade Promo */}
      {!settings.isPro && (
        <TouchableOpacity
          style={[styles.upgradeCard, { flexDirection: rowDir }]}
          onPress={openPaywall}
          activeOpacity={0.88}
        >
          <View style={styles.upgradeIcon}>
            <Ionicons name="diamond" size={22} color="#FDE68A" />
          </View>
          <View style={{ flex: 1, alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
            <Text style={styles.upgradeTitle}>{t.dashboard.upgradeBannerTitle}</Text>
            <Text style={[styles.upgradeSub, { textAlign: alignText }]}>
              {t.dashboard.upgradeBannerSub}
            </Text>
          </View>
          <Ionicons
            name={isRtl ? 'chevron-back' : 'chevron-forward'}
            size={20}
            color="#FFFFFF"
          />
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 110 },
  header: { alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10 },
  greeting: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  shopName: { fontSize: 20, fontWeight: '800', color: Colors.text },
  headerActions: { alignItems: 'center', gap: 8 },
  langPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPillText: { fontSize: 12, fontWeight: '800', color: Colors.text },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.proGoldLight,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  proPillActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  proPillText: { fontSize: 12, fontWeight: '800', color: '#92400E' },

  heroCard: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radii.xl,
    padding: 18,
    marginBottom: 12,
    ...Shadows.floating,
  },
  heroTop: { alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  heroLabel: { fontSize: 13, color: '#CCFBF1', fontWeight: '600' },
  heroBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  heroBadgeText: { fontSize: 11, color: '#FFFFFF', fontWeight: '800' },
  heroAmount: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', marginBottom: 2 },
  heroSub: { fontSize: 12, color: '#99F6E4', marginBottom: 16 },
  heroSplit: {
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  heroStat: { flex: 1, gap: 3 },
  statLabelRow: { alignItems: 'center', gap: 4 },
  heroStatLabel: { fontSize: 11, color: '#E2E8F0', fontWeight: '600' },
  heroStatVal: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  heroDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 12 },

  creditRow: { gap: 10, marginBottom: 16 },
  creditCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 5,
    ...Shadows.card,
  },
  creditIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  creditLabel: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  creditValue: { fontSize: 16, fontWeight: '800' },

  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: 10 },
  sectionTitleInline: { fontSize: 15, fontWeight: '800', color: Colors.text },
  seeAll: { fontSize: 13, fontWeight: '700', color: Colors.primary },

  quickRow: { gap: 8, marginBottom: 6 },
  quickBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
    ...Shadows.card,
  },
  quickIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickText: { fontSize: 11, fontWeight: '700', color: Colors.text, textAlign: 'center' },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  cardHeader: { alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: Colors.text },
  legendRow: { gap: 10 },
  legendItem: { alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  chartRow: { alignItems: 'flex-end', justifyContent: 'space-between', height: 102, paddingTop: 6 },
  chartCol: { flex: 1, alignItems: 'center', gap: 6 },
  barsWrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 78 },
  bar: { width: 9, borderRadius: 5 },
  chartLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '600' },

  listCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.card,
  },
  txRow: { alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 10 },
  txBorder: { borderBottomWidth: 1, borderBottomColor: Colors.surfaceAlt },
  txIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txBody: { flex: 1, gap: 2 },
  txTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  txMeta: { fontSize: 11, color: Colors.textSecondary },
  txAmount: { fontSize: 14, fontWeight: '800' },
  txDue: { fontSize: 10, fontWeight: '700', color: Colors.warning, marginTop: 2 },

  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 26,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800', color: Colors.text },
  emptySub: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center' },

  upgradeCard: {
    marginTop: 16,
    backgroundColor: Colors.darkCard,
    borderRadius: Radii.lg,
    padding: 16,
    alignItems: 'center',
    gap: 12,
  },
  upgradeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(253, 230, 138, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upgradeTitle: { fontSize: 14, fontWeight: '800', color: '#FFFFFF', marginBottom: 2 },
  upgradeSub: { fontSize: 11, color: '#CBD5E1' },
});
