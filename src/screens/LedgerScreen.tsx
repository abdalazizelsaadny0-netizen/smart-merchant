import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Colors, Radii, Shadows } from '../theme';
import { formatMoney } from '../i18n';
import { AdBanner } from '../components/AdBanner';

type FilterKey = 'all' | 'sale' | 'expense' | 'credit';

export const LedgerScreen: React.FC = () => {
  const {
    transactions,
    settings,
    lang,
    isRtl,
    t,
    openNewTransactionModal,
    openEditTransactionModal,
    openInvoiceModal,
    deleteTransaction,
    markTransactionPaid,
  } = useApp();

  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');

  const rowDir = isRtl ? 'row-reverse' : 'row';
  const alignText = isRtl ? 'right' : 'left';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter === 'sale' && tx.type !== 'sale') return false;
      if (filter === 'expense' && tx.type !== 'expense') return false;
      if (filter === 'credit' && tx.totalAmount - tx.paidAmount <= 0.001) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.partyName.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      );
    });
  }, [transactions, filter, search]);

  const listNet = useMemo(() => {
    return filtered.reduce(
      (sum, tx) => sum + (tx.type === 'sale' ? tx.totalAmount : -tx.totalAmount),
      0
    );
  }, [filtered]);

  const confirmDelete = (id: string) => {
    Alert.alert(t.ledger.deleteConfirmTitle, t.ledger.deleteConfirmMsg, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.common.delete, style: 'destructive', onPress: () => void deleteTransaction(id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topArea}>
        <View style={[styles.headerRow, { flexDirection: rowDir }]}>
          <Text style={styles.title}>{t.ledger.title}</Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => openNewTransactionModal('sale')}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>{t.common.add}</Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={[styles.searchBox, { flexDirection: rowDir }]}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { textAlign: alignText }]}
            value={search}
            onChangeText={setSearch}
            placeholder={t.common.search}
            placeholderTextColor={Colors.textMuted}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filterRow, isRtl && { flexDirection: 'row-reverse' }]}
        >
          {(['all', 'sale', 'expense', 'credit'] as FilterKey[]).map((key) => (
            <TouchableOpacity
              key={key}
              style={[styles.filterChip, filter === key && styles.filterChipActive]}
              onPress={() => setFilter(key)}
            >
              <Text style={[styles.filterText, filter === key && styles.filterTextActive]}>
                {t.ledger.filters[key]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Summary Strip */}
        <View style={[styles.summaryStrip, { flexDirection: rowDir }]}>
          <Text style={styles.summaryLabel}>
            {t.ledger.totalFiltered} ({filtered.length})
          </Text>
          <Text
            style={[
              styles.summaryValue,
              { color: listNet >= 0 ? Colors.income : Colors.expense },
            ]}
          >
            {listNet >= 0 ? '+' : ''}
            {formatMoney(listNet, settings.currency, lang)}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
      >
        <AdBanner />

        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="file-tray-outline" size={40} color={Colors.textMuted} />
            <Text style={styles.emptyText}>{t.ledger.noTransactions}</Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => openNewTransactionModal('sale')}
            >
              <Text style={styles.emptyBtnText}>{t.ledger.addFirst}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filtered.map((tx) => {
            const remaining = Math.max(0, tx.totalAmount - tx.paidAmount);
            const dateStr = new Date(tx.createdAt).toLocaleDateString(
              lang === 'ar' ? 'ar-EG' : 'en-US',
              { day: 'numeric', month: 'short' }
            );
            return (
              <View key={tx.id} style={styles.txCard}>
                <View style={[styles.txTop, { flexDirection: rowDir }]}>
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor:
                          tx.type === 'sale' ? Colors.incomeLight : Colors.expenseLight,
                      },
                    ]}
                  >
                    <Ionicons
                      name={tx.type === 'sale' ? 'arrow-up-outline' : 'arrow-down-outline'}
                      size={20}
                      color={tx.type === 'sale' ? Colors.income : Colors.expense}
                    />
                  </View>

                  <View style={{ flex: 1, alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                    <View style={[styles.titleRow, { flexDirection: rowDir }]}>
                      <Text style={styles.txTitle} numberOfLines={1}>
                        {tx.title}
                      </Text>
                      {tx.source !== 'manual' && (
                        <View style={styles.sourceBadge}>
                          <Text style={styles.sourceBadgeText}>
                            {tx.source === 'ai' ? t.ledger.sourceAi : t.ledger.sourceCalc}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.txMeta} numberOfLines={1}>
                      {tx.partyName ? `${tx.partyName} • ` : ''}
                      {tx.quantity}×{formatMoney(tx.unitPrice, settings.currency, lang)} • {dateStr}
                    </Text>
                  </View>

                  <View style={{ alignItems: isRtl ? 'flex-start' : 'flex-end' }}>
                    <Text
                      style={[
                        styles.txTotal,
                        { color: tx.type === 'sale' ? Colors.income : Colors.expense },
                      ]}
                    >
                      {tx.type === 'sale' ? '+' : '-'}
                      {formatMoney(tx.totalAmount, settings.currency, lang)}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            remaining > 0 ? Colors.warningLight : Colors.incomeLight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: remaining > 0 ? '#B45309' : Colors.income },
                        ]}
                      >
                        {remaining > 0
                          ? `${t.ledger.dueBadge} ${formatMoney(remaining, settings.currency, lang)}`
                          : t.ledger.paidBadge}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Action Bar */}
                <View style={[styles.actionsRow, { flexDirection: rowDir }]}>
                  {remaining > 0 && (
                    <TouchableOpacity
                      style={styles.payBtn}
                      onPress={() => void markTransactionPaid(tx.id)}
                    >
                      <Ionicons name="checkmark-done" size={14} color={Colors.income} />
                      <Text style={styles.payBtnText}>{t.ledger.markPaid}</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.actionChip}
                    onPress={() => openInvoiceModal(tx)}
                  >
                    <Ionicons name="logo-whatsapp" size={14} color="#16A34A" />
                    <Text style={styles.actionChipText}>{t.ledger.invoice}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.iconAction}
                    onPress={() => openEditTransactionModal(tx)}
                  >
                    <Ionicons name="create-outline" size={16} color={Colors.textSecondary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.iconAction}
                    onPress={() => confirmDelete(tx.id)}
                  >
                    <Ionicons name="trash-outline" size={16} color={Colors.expense} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  topArea: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingBottom: 10 },
  headerRow: { alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  title: { fontSize: 20, fontWeight: '800', color: Colors.text },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  searchBox: {
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text, paddingVertical: 0 },
  filterRow: { gap: 8, paddingBottom: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  filterTextActive: { color: '#FFFFFF' },
  summaryStrip: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
  },
  summaryLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  summaryValue: { fontSize: 15, fontWeight: '800' },
  listContent: { paddingHorizontal: 16, paddingBottom: 110, paddingTop: 6 },
  txCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
    marginBottom: 10,
    ...Shadows.card,
  },
  txTop: { alignItems: 'center', gap: 10 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  titleRow: { alignItems: 'center', gap: 6 },
  txTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, flexShrink: 1 },
  sourceBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  sourceBadgeText: { fontSize: 9, fontWeight: '800', color: Colors.accent },
  txMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  txTotal: { fontSize: 15, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radii.pill, marginTop: 4 },
  statusText: { fontSize: 10, fontWeight: '800' },
  actionsRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.incomeLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  payBtnText: { fontSize: 11, fontWeight: '800', color: Colors.income },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  actionChipText: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  iconAction: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyText: { fontSize: 14, color: Colors.textSecondary, fontWeight: '600' },
  emptyBtn: { backgroundColor: Colors.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: Radii.pill },
  emptyBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
