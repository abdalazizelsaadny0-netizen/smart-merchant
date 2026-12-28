import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  isCloudAiConfigured,
  parseMerchantTextWithAI,
  scanReceiptWithAI,
} from '../services/aiParser';
import { ParsedAIEntry } from '../types';
import { Colors, Radii, Shadows } from '../theme';
import { formatMoney } from '../i18n';
import { MONETIZATION_CONFIG } from '../services/monetization';

interface SelectedReceipt {
  uri: string;
  base64: string;
  mimeType: string;
}

export const AiAssistantScreen: React.FC = () => {
  const {
    settings,
    lang,
    isRtl,
    t,
    remainingAiQuota,
    consumeAiUse,
    grantRewardedAdBonus,
    addTransaction,
    openPaywall,
    setActiveTab,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [parsed, setParsed] = useState<ParsedAIEntry | null>(null);
  const [receipt, setReceipt] = useState<SelectedReceipt | null>(null);

  const rowDir = isRtl ? 'row-reverse' : 'row';
  const alignText = isRtl ? 'right' : 'left';
  const rewardedEnabled = MONETIZATION_CONFIG.rewardedAdsEnabled;
  const maxFree = MONETIZATION_CONFIG.freeDailyAiLimit + (rewardedEnabled ? settings.dailyAiBonus : 0);
  const cloudEnabled = isCloudAiConfigured();

  const handleWatchRewardedAd = async () => {
    if (!rewardedEnabled) {
      openPaywall();
      return;
    }
    await grantRewardedAdBonus();
    Alert.alert(t.ai.adRewardTitle, t.ai.adRewardMsg);
  };

  const ensureQuota = async (): Promise<boolean> => {
    const allowed = await consumeAiUse();
    if (!allowed) {
      Alert.alert(
        t.ai.limitTitle,
        t.ai.limitMsg,
        rewardedEnabled
          ? [
              { text: t.ai.watchAdBtn, onPress: () => void handleWatchRewardedAd() },
              { text: t.dashboard.upgradeBtn, onPress: openPaywall },
              { text: t.common.cancel, style: 'cancel' },
            ]
          : [
              { text: t.dashboard.upgradeBtn, onPress: openPaywall },
              { text: t.common.cancel, style: 'cancel' },
            ]
      );
      return false;
    }
    return true;
  };

  const handleAnalyze = async (overrideText?: string) => {
    const query = (overrideText ?? inputText).trim();
    if (!query) return;

    if (!(await ensureQuota())) return;

    setAnalyzing(true);
    try {
      const result = await parseMerchantTextWithAI(query, lang);
      setParsed(result);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleScanReceipt = async (img: SelectedReceipt) => {
    if (!cloudEnabled) {
      Alert.alert(t.ai.scanReceipt, t.ai.scanUnconfigured);
      return;
    }
    if (!img.base64) {
      Alert.alert(t.ai.scanReceipt, t.ai.scanError);
      return;
    }
    if (!(await ensureQuota())) return;

    setScanningReceipt(true);
    try {
      const res = await scanReceiptWithAI(img.base64, img.mimeType, lang);
      if (res.status === 'ok') {
        setParsed(res.entry);
      } else if (res.status === 'unconfigured') {
        Alert.alert(t.ai.scanReceipt, t.ai.scanUnconfigured);
      } else {
        Alert.alert(t.ai.scanReceipt, t.ai.scanError);
      }
    } finally {
      setScanningReceipt(false);
    }
  };

  const selectAsset = (asset: ImagePicker.ImagePickerAsset) => {
    const mimeType = asset.mimeType || (asset.uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
    const selected: SelectedReceipt = {
      uri: asset.uri,
      base64: asset.base64 || '',
      mimeType,
    };
    setReceipt(selected);
    if (!cloudEnabled) {
      Alert.alert(t.ai.scanReceipt, t.ai.scanUnconfigured);
    }
  };

  const handlePickGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.65,
        base64: true,
      });
      if (!res.canceled && res.assets[0]) {
        selectAsset(res.assets[0]);
      }
    } catch {
      Alert.alert(t.ai.scanReceipt, t.ai.scanError);
    }
  };

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.65,
        base64: true,
      });
      if (!res.canceled && res.assets[0]) {
        selectAsset(res.assets[0]);
      }
    } catch {
      Alert.alert(t.ai.scanReceipt, t.ai.scanError);
    }
  };

  const handleSaveParsed = async () => {
    if (!parsed) return;
    await addTransaction({
      type: parsed.type,
      title: parsed.title,
      partyName: parsed.partyName,
      partyPhone: '',
      quantity: parsed.quantity,
      unitPrice: parsed.unitPrice,
      totalAmount: parsed.totalAmount,
      paidAmount: parsed.paidAmount,
      status: parsed.status,
      category: parsed.category,
      notes: `${lang === 'ar' ? 'إدخال ذكي:' : 'AI Input:'} ${parsed.rawInput}`,
      source: 'ai',
    });
    setParsed(null);
    setInputText('');
    setReceipt(null);
    Alert.alert(t.ai.savedSuccess, undefined, [
      { text: t.tabs.ledger, onPress: () => setActiveTab('ledger') },
      { text: t.common.confirm },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.header, { flexDirection: rowDir }]}>
        <View style={styles.sparkIcon}>
          <Ionicons name="sparkles" size={24} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1, alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
          <Text style={styles.title}>{t.ai.title}</Text>
          <Text style={[styles.subtitle, { textAlign: alignText }]}>{t.ai.subtitle}</Text>
        </View>
      </View>

      {/* Engine Status Pill */}
      <View
        style={[
          styles.statusPill,
          { flexDirection: rowDir, backgroundColor: cloudEnabled ? Colors.incomeLight : Colors.surfaceAlt },
        ]}
      >
        <View
          style={[
            styles.statusDot,
            { backgroundColor: cloudEnabled ? Colors.income : Colors.textMuted },
          ]}
        />
        <Text
          style={[
            styles.statusPillText,
            { color: cloudEnabled ? '#065F46' : Colors.textSecondary },
          ]}
        >
          {cloudEnabled ? t.ai.cloudReady : t.ai.offlineReady}
        </Text>
      </View>

      {/* Quota Card */}
      <View style={styles.quotaCard}>
        <View style={[styles.quotaTop, { flexDirection: rowDir }]}>
          <Text style={styles.quotaLabel}>
            {t.ai.quotaLabel}{' '}
            <Text style={styles.quotaCount}>
              {settings.isPro
                ? t.ai.unlimited
                : lang === 'ar'
                  ? `متبقي ${remainingAiQuota} من ${maxFree}`
                  : `${remainingAiQuota} of ${maxFree} left`}
            </Text>
          </Text>
          {!settings.isPro && (
            <TouchableOpacity
              style={styles.adBtn}
              onPress={() => (rewardedEnabled ? void handleWatchRewardedAd() : openPaywall())}
            >
              <Ionicons
                name={rewardedEnabled ? 'play-circle' : 'diamond'}
                size={14}
                color="#92400E"
              />
              <Text style={styles.adBtnText}>
                {rewardedEnabled ? t.ai.watchAdBtn : t.dashboard.upgradeBtn}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {!settings.isPro && (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.round((remainingAiQuota / Math.max(1, maxFree)) * 100))}%`,
                },
              ]}
            />
          </View>
        )}
      </View>

      {/* Natural Language Input */}
      <View style={styles.inputCard}>
        <TextInput
          style={[styles.textArea, { textAlign: alignText }]}
          value={inputText}
          onChangeText={setInputText}
          placeholder={t.ai.inputPlaceholder}
          placeholderTextColor={Colors.textMuted}
          multiline
        />

        {receipt && (
          <View style={styles.receiptBox}>
            <View style={[styles.receiptPreview, { flexDirection: rowDir }]}>
              <Image source={{ uri: receipt.uri }} style={styles.receiptThumb} />
              <Text style={[styles.receiptText, { textAlign: alignText }]}>
                {t.ai.imageSelected}
              </Text>
              <TouchableOpacity onPress={() => setReceipt(null)}>
                <Text style={styles.removeText}>{t.ai.removeImage}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.extractBtn, scanningReceipt && { opacity: 0.7 }]}
              onPress={() => void handleScanReceipt(receipt)}
              disabled={scanningReceipt}
            >
              {scanningReceipt ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Ionicons name="scan-outline" size={17} color="#FFFFFF" />
              )}
              <Text style={styles.extractBtnText}>
                {scanningReceipt ? t.ai.scanning : t.ai.scanReceiptBtn}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.tipRow, { flexDirection: rowDir }]}>
          <Ionicons name="mic-outline" size={15} color={Colors.accent} />
          <Text style={[styles.tipText, { textAlign: alignText }]}>{t.ai.voiceTip}</Text>
        </View>

        <View style={[styles.btnRow, { flexDirection: rowDir }]}>
          <TouchableOpacity
            style={[styles.analyzeBtn, analyzing && { opacity: 0.7 }]}
            onPress={() => void handleAnalyze()}
            disabled={analyzing}
            activeOpacity={0.85}
          >
            {analyzing ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Ionicons name="sparkles" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.analyzeText}>
              {analyzing ? t.ai.analyzing : t.ai.analyzeBtn}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Camera + Gallery Receipt Scan Actions */}
        <View style={[styles.scanRow, { flexDirection: rowDir }]}>
          <TouchableOpacity
            style={styles.scanActionBtn}
            onPress={() => void handleTakePhoto()}
            activeOpacity={0.8}
          >
            <Ionicons name="camera-outline" size={18} color={Colors.primaryDark} />
            <Text style={styles.scanActionText}>{t.ai.takePhoto}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.scanActionBtn}
            onPress={() => void handlePickGallery()}
            activeOpacity={0.8}
          >
            <Ionicons name="image-outline" size={18} color={Colors.primaryDark} />
            <Text style={styles.scanActionText}>{t.ai.pickGallery}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick Examples */}
      <Text style={[styles.sectionTitle, { textAlign: alignText }]}>{t.ai.quickExamples}</Text>
      <View style={styles.examplesWrap}>
        {t.ai.examples.map((ex, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.exampleChip}
            onPress={() => {
              setInputText(ex);
              void handleAnalyze(ex);
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.exampleText, { textAlign: alignText }]}>“{ex}”</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Parsed Preview Card */}
      {parsed && (
        <View style={styles.resultCard}>
          <View style={[styles.resultHeader, { flexDirection: rowDir }]}>
            <Text style={styles.resultTitle}>{t.ai.previewTitle}</Text>
            <View style={styles.engineBadge}>
              <Text style={styles.engineBadgeText}>
                {parsed.engine === 'cloud' ? t.ai.engineCloud : t.ai.engineLocal}
              </Text>
            </View>
          </View>

          <View style={[styles.detailRow, { flexDirection: rowDir }]}>
            <Text style={styles.detailLabel}>{t.transactionModal.itemTitle}</Text>
            <Text style={styles.detailVal}>{parsed.title}</Text>
          </View>
          <View style={[styles.detailRow, { flexDirection: rowDir }]}>
            <Text style={styles.detailLabel}>
              {t.transactionModal.qty} / {t.transactionModal.unitPrice}
            </Text>
            <Text style={styles.detailVal}>
              {parsed.quantity} × {formatMoney(parsed.unitPrice, settings.currency, lang)}
            </Text>
          </View>
          <View style={[styles.detailRow, { flexDirection: rowDir }]}>
            <Text style={styles.detailLabel}>{t.common.total}</Text>
            <Text
              style={[
                styles.detailVal,
                { color: parsed.type === 'sale' ? Colors.income : Colors.expense, fontSize: 16 },
              ]}
            >
              {parsed.type === 'sale' ? '+' : '-'}
              {formatMoney(parsed.totalAmount, settings.currency, lang)}
            </Text>
          </View>
          <View style={[styles.detailRow, { flexDirection: rowDir }]}>
            <Text style={styles.detailLabel}>{t.transactionModal.paymentStatus}</Text>
            <Text style={styles.detailVal}>
              {t.ledger.status[parsed.status]} ({t.common.paid}:{' '}
              {formatMoney(parsed.paidAmount, settings.currency, lang)})
            </Text>
          </View>
          {parsed.partyName ? (
            <View style={[styles.detailRow, { flexDirection: rowDir }]}>
              <Text style={styles.detailLabel}>{t.transactionModal.partyName}</Text>
              <Text style={styles.detailVal}>{parsed.partyName}</Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.saveResultBtn} onPress={() => void handleSaveParsed()}>
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.saveResultText}>{t.ai.saveToLedger}</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 110 },
  header: { alignItems: 'center', gap: 12, marginBottom: 10 },
  sparkIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, lineHeight: 18 },

  statusPill: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    marginBottom: 10,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusPillText: { fontSize: 11, fontWeight: '700' },

  quotaCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  quotaTop: { alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  quotaLabel: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  quotaCount: { fontWeight: '800', color: Colors.accent },
  adBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.proGoldLight,
    borderWidth: 1,
    borderColor: '#FCD34D',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  adBtnText: { fontSize: 11, fontWeight: '800', color: '#92400E' },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: Colors.accent, borderRadius: 3 },

  inputCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 16,
    ...Shadows.card,
  },
  textArea: {
    minHeight: 88,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    padding: 12,
    fontSize: 15,
    color: Colors.text,
    textAlignVertical: 'top',
  },
  receiptBox: {
    backgroundColor: Colors.primarySoft,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    marginTop: 10,
    gap: 8,
  },
  receiptPreview: {
    alignItems: 'center',
    gap: 10,
  },
  receiptThumb: { width: 44, height: 44, borderRadius: 8 },
  receiptText: { flex: 1, fontSize: 12, fontWeight: '700', color: Colors.primaryDark },
  removeText: { fontSize: 12, fontWeight: '700', color: Colors.expense },
  extractBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: Radii.sm,
  },
  extractBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  tipRow: { alignItems: 'center', gap: 6, marginTop: 10, marginBottom: 12 },
  tipText: { flex: 1, fontSize: 11, color: Colors.accent, fontWeight: '600' },
  btnRow: { gap: 10 },
  analyzeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingVertical: 13,
    borderRadius: Radii.md,
  },
  analyzeText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  scanRow: { gap: 8, marginTop: 10 },
  scanActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radii.md,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
  },
  scanActionText: { fontSize: 12, fontWeight: '700', color: Colors.primaryDark },

  sectionTitle: { fontSize: 13, fontWeight: '800', color: Colors.textSecondary, marginBottom: 8 },
  examplesWrap: { gap: 8, marginBottom: 16 },
  exampleChip: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  exampleText: { fontSize: 13, fontWeight: '600', color: Colors.text },

  resultCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderColor: Colors.accent,
    padding: 15,
    gap: 8,
    ...Shadows.card,
  },
  resultHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    flexWrap: 'wrap',
    gap: 6,
  },
  resultTitle: { fontSize: 14, fontWeight: '800', color: Colors.accent },
  engineBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  engineBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.accent },
  detailRow: {
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceAlt,
  },
  detailLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  detailVal: { fontSize: 13, color: Colors.text, fontWeight: '800' },
  saveResultBtn: {
    marginTop: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveResultText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});
