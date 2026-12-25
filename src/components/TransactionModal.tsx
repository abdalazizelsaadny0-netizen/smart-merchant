import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { PaymentStatus, TransactionType } from '../types';
import { Colors, Radii } from '../theme';
import { formatMoney } from '../i18n';

export const TransactionModal: React.FC = () => {
  const {
    txModalVisible,
    txModalInitialType,
    editingTx,
    closeTransactionModal,
    addTransaction,
    updateTransaction,
    settings,
    lang,
    isRtl,
    t,
  } = useApp();

  const [type, setType] = useState<TransactionType>('sale');
  const [title, setTitle] = useState('');
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [qty, setQty] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [status, setStatus] = useState<PaymentStatus>('paid');
  const [paidNow, setPaidNow] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!txModalVisible) return;
    if (editingTx) {
      setType(editingTx.type);
      setTitle(editingTx.title);
      setPartyName(editingTx.partyName);
      setPartyPhone(editingTx.partyPhone);
      setQty(String(editingTx.quantity));
      setUnitPrice(String(editingTx.unitPrice));
      setStatus(editingTx.status);
      setPaidNow(String(editingTx.paidAmount));
      setCategory(editingTx.category);
      setNotes(editingTx.notes);
    } else {
      const cats = txModalInitialType === 'sale' ? t.transactionModal.categoriesSale : t.transactionModal.categoriesExpense;
      setType(txModalInitialType);
      setTitle('');
      setPartyName('');
      setPartyPhone('');
      setQty('1');
      setUnitPrice('');
      setStatus('paid');
      setPaidNow('');
      setCategory(cats[0]);
      setNotes('');
    }
  }, [txModalVisible, editingTx, txModalInitialType, t]);

  const parsedQty = Math.max(1, parseFloat(qty) || 1);
  const parsedPrice = Math.max(0, parseFloat(unitPrice) || 0);
  const computedTotal = Math.round(parsedQty * parsedPrice * 100) / 100;
  const computedPaid =
    status === 'paid'
      ? computedTotal
      : status === 'credit'
        ? 0
        : Math.min(computedTotal, Math.max(0, parseFloat(paidNow) || 0));
  const remaining = Math.max(0, computedTotal - computedPaid);

  const categories = type === 'sale' ? t.transactionModal.categoriesSale : t.transactionModal.categoriesExpense;

  const handleSave = async () => {
    if (!title.trim() || computedTotal <= 0) {
      Alert.alert(t.transactionModal.validationTitle, t.transactionModal.validationMsg);
      return;
    }

    const finalStatus: PaymentStatus =
      computedPaid >= computedTotal ? 'paid' : computedPaid <= 0 ? 'credit' : 'partial';

    if (editingTx) {
      await updateTransaction({
        ...editingTx,
        type,
        title: title.trim(),
        partyName: partyName.trim(),
        partyPhone: partyPhone.trim(),
        quantity: parsedQty,
        unitPrice: parsedPrice,
        totalAmount: computedTotal,
        paidAmount: computedPaid,
        status: finalStatus,
        category: category || categories[0],
        notes: notes.trim(),
      });
    } else {
      await addTransaction({
        type,
        title: title.trim(),
        partyName: partyName.trim(),
        partyPhone: partyPhone.trim(),
        quantity: parsedQty,
        unitPrice: parsedPrice,
        totalAmount: computedTotal,
        paidAmount: computedPaid,
        status: finalStatus,
        category: category || categories[0],
        notes: notes.trim(),
        source: 'manual',
      });
    }
    closeTransactionModal();
  };

  const alignText = isRtl ? 'right' : 'left';

  return (
    <Modal visible={txModalVisible} animationType="slide" transparent onRequestClose={closeTransactionModal}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={[styles.header, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
            <Text style={styles.headerTitle}>
              {editingTx
                ? t.transactionModal.editTitle
                : type === 'sale'
                  ? t.transactionModal.newSale
                  : t.transactionModal.newExpense}
            </Text>
            <TouchableOpacity onPress={closeTransactionModal} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Type Switch */}
            <View style={[styles.switchRow, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
              <TouchableOpacity
                style={[styles.switchBtn, type === 'sale' && styles.saleActive]}
                onPress={() => {
                  setType('sale');
                  setCategory(t.transactionModal.categoriesSale[0]);
                }}
              >
                <Ionicons name="arrow-up-circle" size={18} color={type === 'sale' ? '#FFFFFF' : Colors.income} />
                <Text style={[styles.switchText, type === 'sale' && styles.switchTextActive]}>
                  {t.transactionModal.typeSale}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.switchBtn, type === 'expense' && styles.expenseActive]}
                onPress={() => {
                  setType('expense');
                  setCategory(t.transactionModal.categoriesExpense[0]);
                }}
              >
                <Ionicons name="arrow-down-circle" size={18} color={type === 'expense' ? '#FFFFFF' : Colors.expense} />
                <Text style={[styles.switchText, type === 'expense' && styles.switchTextActive]}>
                  {t.transactionModal.typeExpense}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Title */}
            <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.itemTitle}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText }]}
              value={title}
              onChangeText={setTitle}
              placeholder={t.transactionModal.itemPlaceholder}
              placeholderTextColor={Colors.textMuted}
            />

            {/* Qty + Unit Price */}
            <View style={[styles.twoCol, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.qty}</Text>
                <TextInput
                  style={[styles.input, { textAlign: alignText }]}
                  value={qty}
                  onChangeText={setQty}
                  keyboardType="numeric"
                  placeholder="1"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
              <View style={{ flex: 1.5 }}>
                <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.unitPrice}</Text>
                <TextInput
                  style={[styles.input, { textAlign: alignText }]}
                  value={unitPrice}
                  onChangeText={setUnitPrice}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            </View>

            {/* Computed Total Box */}
            <View style={[styles.totalBanner, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
              <Text style={styles.totalLabel}>{t.transactionModal.totalAmount}</Text>
              <Text style={[styles.totalValue, { color: type === 'sale' ? Colors.income : Colors.expense }]}>
                {formatMoney(computedTotal, settings.currency, lang)}
              </Text>
            </View>

            {/* Payment Status */}
            <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.paymentStatus}</Text>
            <View style={[styles.statusRow, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
              {(['paid', 'partial', 'credit'] as PaymentStatus[]).map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.statusChip, status === s && styles.statusChipActive]}
                  onPress={() => {
                    setStatus(s);
                    if (s === 'partial' && !paidNow && computedTotal > 0) {
                      setPaidNow(String(Math.round(computedTotal / 2)));
                    }
                  }}
                >
                  <Text style={[styles.statusChipText, status === s && styles.statusChipTextActive]}>
                    {t.ledger.status[s]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {status === 'partial' && (
              <View>
                <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.paidNow}</Text>
                <TextInput
                  style={[styles.input, { textAlign: alignText }]}
                  value={paidNow}
                  onChangeText={setPaidNow}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                />
                <Text style={[styles.dueHint, { textAlign: alignText }]}>
                  {t.common.remaining}: {formatMoney(remaining, settings.currency, lang)}
                </Text>
              </View>
            )}

            {/* Party Name & Phone */}
            <View style={[styles.twoCol, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.partyName}</Text>
                <TextInput
                  style={[styles.input, { textAlign: alignText }]}
                  value={partyName}
                  onChangeText={setPartyName}
                  placeholder={t.transactionModal.partyPlaceholder}
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.partyPhone}</Text>
                <TextInput
                  style={[styles.input, { textAlign: alignText }]}
                  value={partyPhone}
                  onChangeText={setPartyPhone}
                  keyboardType="phone-pad"
                  placeholder={t.transactionModal.phonePlaceholder}
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            </View>

            {/* Category Chips */}
            <Text style={[styles.label, { textAlign: alignText }]}>{t.transactionModal.category}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.catScroll, isRtl && { flexDirection: 'row-reverse' }]}
            >
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, category === cat && styles.catChipActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.catChipText, category === cat && styles.catChipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Notes */}
            <Text style={[styles.label, { textAlign: alignText }]}>{t.common.notes}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText, minHeight: 54 }]}
              value={notes}
              onChangeText={setNotes}
              placeholder={t.transactionModal.notesPlaceholder}
              placeholderTextColor={Colors.textMuted}
              multiline
            />

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.88}>
              <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>{t.common.save}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
    maxHeight: '92%',
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    gap: 10,
    marginBottom: 12,
  },
  switchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  saleActive: {
    backgroundColor: Colors.income,
    borderColor: Colors.income,
  },
  expenseActive: {
    backgroundColor: Colors.expense,
    borderColor: Colors.expense,
  },
  switchText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  switchTextActive: {
    color: '#FFFFFF',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 8,
    marginBottom: 5,
  },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.text,
  },
  twoCol: {
    gap: 10,
  },
  totalBanner: {
    marginTop: 12,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statusRow: {
    gap: 6,
  },
  statusChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  statusChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  statusChipTextActive: {
    color: Colors.primaryDark,
  },
  dueHint: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.warning,
    marginTop: 4,
  },
  catScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  saveBtn: {
    marginTop: 18,
    marginBottom: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
