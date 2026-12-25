import React from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { buildInvoiceText, openWhatsAppInvoice, shareInvoicePdf } from '../services/invoiceService';
import { Colors, Radii } from '../theme';
import { formatMoney } from '../i18n';

export const InvoiceModal: React.FC = () => {
  const { invoiceTx, closeInvoiceModal, settings, lang, isRtl, t, openPaywall } = useApp();

  if (!invoiceTx) return null;

  const remaining = Math.max(0, invoiceTx.totalAmount - invoiceTx.paidAmount);
  const invText = buildInvoiceText(invoiceTx, settings);
  const alignText = isRtl ? 'right' : 'left';

  const handleSharePdf = async () => {
    const ok = await shareInvoicePdf(invoiceTx, settings);
    if (!ok) {
      Alert.alert(t.invoice.title, t.invoice.printError);
    }
  };

  const handleWhatsApp = async () => {
    await openWhatsAppInvoice(invoiceTx, settings);
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(invText);
    Alert.alert(t.common.copied);
  };

  return (
    <Modal visible={!!invoiceTx} animationType="fade" transparent onRequestClose={closeInvoiceModal}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.header, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
            <Text style={styles.headerTitle}>{t.invoice.title}</Text>
            <TouchableOpacity onPress={closeInvoiceModal} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Invoice Preview Card */}
            <View style={styles.preview}>
              <View style={[styles.previewTop, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                <View style={{ alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
                  <Text style={styles.shopTitle}>{settings.shopName || t.appName}</Text>
                  <Text style={styles.metaText}>
                    {t.invoice.invoiceNumber}: #{invoiceTx.id.slice(-6).toUpperCase()}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: remaining > 0 ? Colors.warningLight : Colors.incomeLight },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      { color: remaining > 0 ? '#B45309' : Colors.income },
                    ]}
                  >
                    {remaining > 0 ? t.ledger.dueBadge : t.ledger.paidBadge}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <Text style={[styles.itemName, { textAlign: alignText }]}>{invoiceTx.title}</Text>
              {invoiceTx.partyName ? (
                <Text style={[styles.metaText, { textAlign: alignText }]}>
                  {t.invoice.customer}: {invoiceTx.partyName}
                </Text>
              ) : null}

              <View style={[styles.row, { flexDirection: isRtl ? 'row-reverse' : 'row', marginTop: 10 }]}>
                <Text style={styles.rowLabel}>{t.common.total}</Text>
                <Text style={styles.rowVal}>{formatMoney(invoiceTx.totalAmount, settings.currency, lang)}</Text>
              </View>
              <View style={[styles.row, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                <Text style={styles.rowLabel}>{t.common.paid}</Text>
                <Text style={styles.rowVal}>{formatMoney(invoiceTx.paidAmount, settings.currency, lang)}</Text>
              </View>
              {remaining > 0 && (
                <View style={[styles.row, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
                  <Text style={[styles.rowLabel, { color: Colors.warning, fontWeight: '700' }]}>
                    {t.common.remaining}
                  </Text>
                  <Text style={[styles.rowVal, { color: Colors.warning }]}>
                    {formatMoney(remaining, settings.currency, lang)}
                  </Text>
                </View>
              )}

              {!settings.isPro && (
                <TouchableOpacity
                  style={styles.watermarkBox}
                  onPress={() => {
                    closeInvoiceModal();
                    openPaywall();
                  }}
                >
                  <Text style={styles.watermarkText}>{t.invoice.watermarkNote}</Text>
                  <Text style={styles.watermarkLink}>{t.invoice.removeWatermark}</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Actions */}
            <TouchableOpacity style={styles.waBtn} onPress={handleWhatsApp} activeOpacity={0.88}>
              <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
              <Text style={styles.btnText}>{t.invoice.sendWhatsapp}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.pdfBtn} onPress={handleSharePdf} activeOpacity={0.88}>
              <Ionicons name="document-text-outline" size={20} color="#FFFFFF" />
              <Text style={styles.btnText}>{t.invoice.sharePdf}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.copyBtn} onPress={handleCopy} activeOpacity={0.85}>
              <Ionicons name="copy-outline" size={18} color={Colors.primaryDark} />
              <Text style={styles.copyText}>{t.invoice.copyText}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: 18,
    maxHeight: '88%',
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  previewTop: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  shopTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderStrong,
    marginVertical: 10,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
  },
  row: {
    justifyContent: 'space-between',
    marginTop: 6,
  },
  rowLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  rowVal: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  watermarkBox: {
    marginTop: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: Radii.sm,
    padding: 8,
    alignItems: 'center',
    gap: 4,
  },
  watermarkText: {
    fontSize: 11,
    color: '#92400E',
    textAlign: 'center',
  },
  watermarkLink: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
  },
  waBtn: {
    backgroundColor: '#16A34A',
    borderRadius: Radii.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  pdfBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  copyBtn: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    borderRadius: Radii.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  copyText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
});
