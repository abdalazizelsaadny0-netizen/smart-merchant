import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { calculatePricing } from '../services/pricingEngine';
import { generateMarketingCopyWithAI } from '../services/aiParser';
import { Colors, Radii, Shadows } from '../theme';
import { formatMoney } from '../i18n';
import { AdBanner } from '../components/AdBanner';

export const PricingScreen: React.FC = () => {
  const {
    products,
    settings,
    lang,
    isRtl,
    t,
    addProduct,
    deleteProduct,
    addTransaction,
    setActiveTab,
  } = useApp();

  const [name, setName] = useState('');
  const [costPrice, setCostPrice] = useState('250');
  const [shippingCost, setShippingCost] = useState('45');
  const [adCost, setAdCost] = useState('50');
  const [platformFeePct, setPlatformFeePct] = useState('3');
  const [returnRatePct, setReturnRatePct] = useState('5');
  const [targetMarginPct, setTargetMarginPct] = useState('25');
  const [expectedQty, setExpectedQty] = useState('50');
  const [marketingPost, setMarketingPost] = useState('');
  const [generatingCopy, setGeneratingCopy] = useState(false);

  const rowDir = isRtl ? 'row-reverse' : 'row';
  const alignText = isRtl ? 'right' : 'left';

  const result = useMemo(
    () =>
      calculatePricing({
        costPrice: parseFloat(costPrice) || 0,
        shippingCost: parseFloat(shippingCost) || 0,
        adCost: parseFloat(adCost) || 0,
        platformFeePct: parseFloat(platformFeePct) || 0,
        returnRatePct: parseFloat(returnRatePct) || 0,
        targetMarginPct: parseFloat(targetMarginPct) || 0,
        expectedMonthlyQty: parseFloat(expectedQty) || 0,
      }),
    [costPrice, shippingCost, adCost, platformFeePct, returnRatePct, targetMarginPct, expectedQty]
  );

  const handleSaveProduct = async () => {
    const productName = name.trim() || (lang === 'ar' ? 'منتج جديد' : 'New Product');
    await addProduct({
      name: productName,
      costPrice: parseFloat(costPrice) || 0,
      shippingCost: parseFloat(shippingCost) || 0,
      adCost: parseFloat(adCost) || 0,
      platformFeePct: parseFloat(platformFeePct) || 0,
      returnRatePct: parseFloat(returnRatePct) || 0,
      targetMarginPct: parseFloat(targetMarginPct) || 0,
      recommendedPrice: Math.round(result.recommendedPrice * 100) / 100,
      netProfitPerUnit: Math.round(result.netProfitPerUnit * 100) / 100,
      expectedMonthlyQty: parseFloat(expectedQty) || 0,
    });
    Alert.alert(t.pricing.productSavedMsg);
  };

  const handleRecordSale = async () => {
    const productName = name.trim() || (lang === 'ar' ? 'بيع منتج مسعّر' : 'Priced Product Sale');
    const roundedPrice = Math.round(result.recommendedPrice * 100) / 100;
    await addTransaction({
      type: 'sale',
      title: productName,
      partyName: '',
      partyPhone: '',
      quantity: 1,
      unitPrice: roundedPrice,
      totalAmount: roundedPrice,
      paidAmount: roundedPrice,
      status: 'paid',
      category: lang === 'ar' ? 'مبيعات عامة' : 'General Sales',
      notes: `${lang === 'ar' ? 'ربح متوقع:' : 'Est. Profit:'} ${formatMoney(result.netProfitPerUnit, settings.currency, lang)}`,
      source: 'calculator',
    });
    Alert.alert(t.pricing.saleAddedMsg, undefined, [
      { text: t.tabs.ledger, onPress: () => setActiveTab('ledger') },
      { text: t.common.confirm },
    ]);
  };

  const handleGenerateCopy = async () => {
    setGeneratingCopy(true);
    try {
      const post = await generateMarketingCopyWithAI(
        name,
        Math.round(result.recommendedPrice),
        settings.currency,
        settings.shopName,
        lang
      );
      setMarketingPost(post);
    } finally {
      setGeneratingCopy(false);
    }
  };

  const handleCopyPost = async () => {
    await Clipboard.setStringAsync(marketingPost);
    Alert.alert(t.common.copied);
  };

  const loadProduct = (p: (typeof products)[0]) => {
    setName(p.name);
    setCostPrice(String(p.costPrice));
    setShippingCost(String(p.shippingCost));
    setAdCost(String(p.adCost));
    setPlatformFeePct(String(p.platformFeePct));
    setReturnRatePct(String(p.returnRatePct));
    setTargetMarginPct(String(p.targetMarginPct));
    setExpectedQty(String(p.expectedMonthlyQty));
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { textAlign: alignText }]}>{t.pricing.title}</Text>
      <Text style={[styles.subtitle, { textAlign: alignText }]}>{t.pricing.subtitle}</Text>

      {/* Live Result Hero */}
      <View style={styles.resultHero}>
        <Text style={styles.resultHeroLabel}>{t.pricing.recommendedPrice}</Text>
        <Text style={styles.resultHeroPrice}>
          {formatMoney(result.recommendedPrice, settings.currency, lang)}
        </Text>

        <View style={[styles.heroGrid, { flexDirection: rowDir }]}>
          <View style={styles.heroCell}>
            <Text style={styles.cellLabel}>{t.pricing.netProfitUnit}</Text>
            <Text style={[styles.cellValue, { color: '#6EE7B7' }]}>
              {formatMoney(result.netProfitPerUnit, settings.currency, lang)}
            </Text>
          </View>
          <View style={styles.heroCell}>
            <Text style={styles.cellLabel}>{t.pricing.breakEven}</Text>
            <Text style={styles.cellValue}>
              {formatMoney(result.breakEvenPrice, settings.currency, lang)}
            </Text>
          </View>
          <View style={styles.heroCell}>
            <Text style={styles.cellLabel}>{t.pricing.roiLabel}</Text>
            <Text style={[styles.cellValue, { color: '#FDE68A' }]}>
              {Math.round(result.roiPct)}%
            </Text>
          </View>
        </View>

        <View style={[styles.monthlyBar, { flexDirection: rowDir }]}>
          <Text style={styles.monthlyText}>
            {t.pricing.monthlyProfit}:{' '}
            <Text style={{ fontWeight: '900', color: '#FFFFFF' }}>
              {formatMoney(result.monthlyProfit, settings.currency, lang)}
            </Text>
          </Text>
        </View>
      </View>

      {!result.isValidRate && (
        <View style={styles.warnBox}>
          <Ionicons name="warning" size={18} color={Colors.warning} />
          <Text style={[styles.warnText, { textAlign: alignText }]}>{t.pricing.warningHighFees}</Text>
        </View>
      )}

      {/* Inputs Card */}
      <View style={styles.card}>
        <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.productName}</Text>
        <TextInput
          style={[styles.input, { textAlign: alignText }]}
          value={name}
          onChangeText={setName}
          placeholder={t.pricing.productPlaceholder}
          placeholderTextColor={Colors.textMuted}
        />

        <View style={[styles.twoCol, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.costPrice}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText }]}
              value={costPrice}
              onChangeText={setCostPrice}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.shippingCost}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText }]}
              value={shippingCost}
              onChangeText={setShippingCost}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <View style={[styles.twoCol, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.adCost}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText }]}
              value={adCost}
              onChangeText={setAdCost}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.expectedQty}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText }]}
              value={expectedQty}
              onChangeText={setExpectedQty}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={[styles.twoCol, { flexDirection: rowDir }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.platformFee}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText }]}
              value={platformFeePct}
              onChangeText={setPlatformFeePct}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.returnRate}</Text>
            <TextInput
              style={[styles.input, { textAlign: alignText }]}
              value={returnRatePct}
              onChangeText={setReturnRatePct}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <Text style={[styles.label, { textAlign: alignText }]}>{t.pricing.targetMargin}</Text>
        <TextInput
          style={[styles.input, { textAlign: alignText }]}
          value={targetMarginPct}
          onChangeText={setTargetMarginPct}
          keyboardType="decimal-pad"
        />

        {/* Quick margin preset chips */}
        <View style={[styles.presetRow, { flexDirection: rowDir }]}>
          {['15', '25', '35', '45'].map((pct) => (
            <TouchableOpacity
              key={pct}
              style={[styles.presetChip, targetMarginPct === pct && styles.presetChipActive]}
              onPress={() => setTargetMarginPct(pct)}
            >
              <Text style={[styles.presetText, targetMarginPct === pct && styles.presetTextActive]}>
                {pct}%
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Actions */}
        <View style={[styles.actionsRow, { flexDirection: rowDir }]}>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleSaveProduct()}>
            <Ionicons name="bookmark-outline" size={17} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>{t.pricing.saveProduct}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleRecordSale()}>
            <Ionicons name="add-circle-outline" size={17} color={Colors.primaryDark} />
            <Text style={styles.secondaryBtnText}>{t.pricing.recordSale}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.aiCopyBtn, generatingCopy && { opacity: 0.7 }]}
          onPress={() => void handleGenerateCopy()}
          disabled={generatingCopy}
        >
          {generatingCopy ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Ionicons name="sparkles" size={17} color="#FFFFFF" />
          )}
          <Text style={styles.aiCopyText}>
            {generatingCopy ? t.ai.analyzing : t.pricing.generateCopy}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Marketing Post Preview */}
      {marketingPost.length > 0 && (
        <View style={styles.copyCard}>
          <View style={[styles.copyHeader, { flexDirection: rowDir }]}>
            <Text style={styles.copyTitle}>{t.pricing.copyTitle}</Text>
            <TouchableOpacity style={styles.copyPill} onPress={() => void handleCopyPost()}>
              <Ionicons name="copy-outline" size={14} color={Colors.accent} />
              <Text style={styles.copyPillText}>{t.common.copy}</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.copyBody, { textAlign: alignText }]}>{marketingPost}</Text>
        </View>
      )}

      <AdBanner />

      {/* Saved Products */}
      <Text style={[styles.sectionTitle, { textAlign: alignText }]}>{t.pricing.savedProducts}</Text>
      {products.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{t.pricing.noSavedProducts}</Text>
        </View>
      ) : (
        products.map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[styles.prodCard, { flexDirection: rowDir }]}
            onPress={() => loadProduct(p)}
            activeOpacity={0.8}
          >
            <View style={{ flex: 1, alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
              <Text style={styles.prodName}>{p.name}</Text>
              <Text style={styles.prodMeta}>
                {t.pricing.netProfitUnit}: {formatMoney(p.netProfitPerUnit, settings.currency, lang)} •{' '}
                {p.targetMarginPct}%
              </Text>
            </View>
            <Text style={styles.prodPrice}>
              {formatMoney(p.recommendedPrice, settings.currency, lang)}
            </Text>
            <TouchableOpacity
              onPress={() => void deleteProduct(p.id)}
              style={styles.delBtn}
            >
              <Ionicons name="trash-outline" size={16} color={Colors.expense} />
            </TouchableOpacity>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 110 },
  title: { fontSize: 20, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, marginBottom: 12 },

  resultHero: {
    backgroundColor: Colors.primaryDark,
    borderRadius: Radii.xl,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    ...Shadows.floating,
  },
  resultHeroLabel: { fontSize: 12, color: '#CCFBF1', fontWeight: '600' },
  resultHeroPrice: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', marginVertical: 4 },
  heroGrid: { width: '100%', gap: 8, marginTop: 8 },
  heroCell: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    borderRadius: Radii.md,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  cellLabel: { fontSize: 10, color: '#CBD5E1', marginBottom: 3, textAlign: 'center' },
  cellValue: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  monthlyBar: {
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  monthlyText: { fontSize: 12, color: '#CCFBF1', fontWeight: '600' },

  warnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.warningLight,
    borderRadius: Radii.md,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  warnText: { flex: 1, fontSize: 12, color: '#92400E', fontWeight: '600' },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 12,
    ...Shadows.card,
  },
  label: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary, marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  twoCol: { gap: 10 },
  presetRow: { gap: 8, marginTop: 8, marginBottom: 12 },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  presetText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  presetTextActive: { color: Colors.primaryDark },

  actionsRow: { gap: 8, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  secondaryBtnText: { color: Colors.primaryDark, fontSize: 12, fontWeight: '800' },
  aiCopyBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  aiCopyText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  copyCard: {
    backgroundColor: Colors.accentLight,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    padding: 14,
    marginBottom: 12,
  },
  copyHeader: { alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  copyTitle: { fontSize: 12, fontWeight: '800', color: Colors.accent, flex: 1 },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  copyPillText: { fontSize: 11, fontWeight: '800', color: Colors.accent },
  copyBody: { fontSize: 13, color: Colors.text, lineHeight: 21 },

  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.text, marginTop: 6, marginBottom: 8 },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center' },
  prodCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 13,
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
    ...Shadows.card,
  },
  prodName: { fontSize: 14, fontWeight: '800', color: Colors.text },
  prodMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  prodPrice: { fontSize: 14, fontWeight: '800', color: Colors.primaryDark },
  delBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: Colors.expenseLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
