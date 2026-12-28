import React, { useState } from 'react';
import {
  Alert,
  Linking,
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
import { CURRENCIES } from '../i18n';
import { exportTransactionsCsv } from '../services/storage';
import { Colors, Radii, Shadows } from '../theme';

const DEVELOPER_EMAIL = 'abdalazizelsaadny0@gmail.com';
const PRIVACY_POLICY_URL =
  'https://abdalazizelsaadny0-netizen.github.io/smart-merchant/privacy-policy.html';

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    transactions,
    lang,
    isRtl,
    t,
    updateSettings,
    setLanguage,
    setCurrency,
    openPaywall,
    loadDemoData,
    clearAllData,
  } = useApp();

  const [shopName, setShopName] = useState(settings.shopName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);

  const rowDir = isRtl ? 'row-reverse' : 'row';
  const alignText = isRtl ? 'right' : 'left';

  const handleSaveProfile = async () => {
    await updateSettings({
      shopName: shopName.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
    });
    Alert.alert(t.settings.profileSaved);
  };

  const handleExportCsv = async () => {
    const csv = exportTransactionsCsv(transactions);
    await Clipboard.setStringAsync(csv);
    Alert.alert(t.settings.exportedTitle, t.settings.exportedMsg);
  };

  const handleClear = () => {
    Alert.alert(t.settings.clearConfirmTitle, t.settings.clearConfirmMsg, [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.common.delete, style: 'destructive', onPress: () => void clearAllData() },
    ]);
  };

  const handleEmailSupport = async () => {
    const subject = encodeURIComponent(
      lang === 'ar' ? 'دعم تطبيق التاجر الذكي' : 'Smart Merchant App Support'
    );
    try {
      await Linking.openURL(`mailto:${DEVELOPER_EMAIL}?subject=${subject}`);
    } catch {
      await Clipboard.setStringAsync(DEVELOPER_EMAIL);
      Alert.alert(t.common.copied, DEVELOPER_EMAIL);
    }
  };

  const handleOpenPrivacy = async () => {
    try {
      await Linking.openURL(PRIVACY_POLICY_URL);
    } catch {
      await Clipboard.setStringAsync(PRIVACY_POLICY_URL);
      Alert.alert(t.common.copied, PRIVACY_POLICY_URL);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { textAlign: alignText }]}>{t.settings.title}</Text>

      {/* Subscription Card */}
      <View style={styles.proCard}>
        <View style={[styles.proTop, { flexDirection: rowDir }]}>
          <View style={{ alignItems: isRtl ? 'flex-end' : 'flex-start', flex: 1 }}>
            <Text style={styles.proLabel}>{t.settings.currentPlan}</Text>
            <Text style={styles.proPlanName}>
              {settings.isPro
                ? settings.proPlan === 'annual'
                  ? t.settings.planAnnual
                  : t.settings.planMonthly
                : t.settings.planFree}
            </Text>
          </View>
          <Ionicons name="diamond" size={28} color="#FDE68A" />
        </View>

        <View style={[styles.proBtns, { flexDirection: rowDir }]}>
          <TouchableOpacity style={styles.proActionBtn} onPress={openPaywall}>
            <Text style={styles.proActionText}>{t.settings.managePro}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Language & Currency */}
      <View style={styles.card}>
        <Text style={[styles.sectionTitle, { textAlign: alignText }]}>{t.settings.language}</Text>
        <View style={[styles.toggleRow, { flexDirection: rowDir }]}>
          <TouchableOpacity
            style={[styles.toggleChip, lang === 'ar' && styles.toggleChipActive]}
            onPress={() => void setLanguage('ar')}
          >
            <Text style={[styles.toggleText, lang === 'ar' && styles.toggleTextActive]}>
              العربية (RTL)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleChip, lang === 'en' && styles.toggleChipActive]}
            onPress={() => void setLanguage('en')}
          >
            <Text style={[styles.toggleText, lang === 'en' && styles.toggleTextActive]}>
              English (LTR)
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { textAlign: alignText, marginTop: 14 }]}>
          {t.settings.currency}
        </Text>
        <View style={[styles.currencyGrid, { flexDirection: rowDir }]}>
          {CURRENCIES.map((c) => {
            const active = settings.currency === c.code;
            return (
              <TouchableOpacity
                key={c.code}
                style={[styles.currencyChip, active && styles.toggleChipActive]}
                onPress={() => void setCurrency(c.code)}
              >
                <Text style={[styles.currencyCode, active && styles.toggleTextActive]}>
                  {c.code}
                </Text>
                <Text style={[styles.currencySym, active && { color: '#CCFBF1' }]}>
                  {lang === 'ar' ? c.symbolAr : c.nameEn.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Shop Profile */}
      <View style={styles.card}>
        <Text style={[styles.sectionTitle, { textAlign: alignText }]}>
          {t.settings.shopProfile}
        </Text>
        <Text style={[styles.label, { textAlign: alignText }]}>{t.settings.shopName}</Text>
        <TextInput
          style={[styles.input, { textAlign: alignText }]}
          value={shopName}
          onChangeText={setShopName}
        />
        <Text style={[styles.label, { textAlign: alignText }]}>{t.settings.ownerName}</Text>
        <TextInput
          style={[styles.input, { textAlign: alignText }]}
          value={ownerName}
          onChangeText={setOwnerName}
        />
        <Text style={[styles.label, { textAlign: alignText }]}>{t.settings.phone}</Text>
        <TextInput
          style={[styles.input, { textAlign: alignText }]}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <Text style={[styles.label, { textAlign: alignText }]}>{t.settings.address}</Text>
        <TextInput
          style={[styles.input, { textAlign: alignText }]}
          value={address}
          onChangeText={setAddress}
        />
        <TouchableOpacity style={styles.saveBtn} onPress={() => void handleSaveProfile()}>
          <Text style={styles.saveBtnText}>{t.settings.saveProfile}</Text>
        </TouchableOpacity>
      </View>

      {/* Data Backup */}
      <View style={styles.card}>
        <Text style={[styles.sectionTitle, { textAlign: alignText }]}>{t.settings.dataBackup}</Text>
        <TouchableOpacity
          style={[styles.listRow, { flexDirection: rowDir }]}
          onPress={() => void handleExportCsv()}
        >
          <Ionicons name="download-outline" size={20} color={Colors.primary} />
          <Text style={[styles.listText, { textAlign: alignText }]}>{t.settings.exportCsv}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.listRow, { flexDirection: rowDir }]}
          onPress={() => void loadDemoData()}
        >
          <Ionicons name="refresh-outline" size={20} color={Colors.accent} />
          <Text style={[styles.listText, { textAlign: alignText }]}>{t.settings.loadDemo}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.listRow, { flexDirection: rowDir, borderBottomWidth: 0 }]}
          onPress={handleClear}
        >
          <Ionicons name="trash-outline" size={20} color={Colors.expense} />
          <Text style={[styles.listText, { textAlign: alignText, color: Colors.expense }]}>
            {t.settings.clearData}
          </Text>
        </TouchableOpacity>
      </View>

      {/* About & Support */}
      <View style={styles.aboutCard}>
        <Text style={[styles.aboutTitle, { textAlign: alignText }]}>
          {t.settings.aboutTitle}
        </Text>
        <TouchableOpacity
          style={[styles.listRow, { flexDirection: rowDir, borderBottomColor: Colors.primaryLight }]}
          onPress={() => void handleEmailSupport()}
        >
          <Ionicons name="mail-outline" size={20} color={Colors.primaryDark} />
          <View style={{ flex: 1, alignItems: isRtl ? 'flex-end' : 'flex-start' }}>
            <Text style={styles.aboutRowLabel}>{t.settings.aboutSupport}</Text>
            <Text style={styles.aboutRowValue}>{DEVELOPER_EMAIL}</Text>
          </View>
          <Ionicons
            name={isRtl ? 'chevron-back' : 'chevron-forward'}
            size={18}
            color={Colors.primary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.listRow, { flexDirection: rowDir, borderBottomWidth: 0 }]}
          onPress={() => void handleOpenPrivacy()}
        >
          <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primaryDark} />
          <Text style={[styles.listText, { textAlign: alignText, color: Colors.primaryDark }]}>
            {t.settings.aboutPrivacy}
          </Text>
          <Ionicons
            name={isRtl ? 'chevron-back' : 'chevron-forward'}
            size={18}
            color={Colors.primary}
          />
        </TouchableOpacity>

        <Text style={styles.aboutMeta}>
          {t.appName} • {t.settings.aboutVersion} • {t.settings.aboutDeveloper}: Zoz
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 110 },
  title: { fontSize: 20, fontWeight: '800', color: Colors.text, marginBottom: 12 },

  proCard: {
    backgroundColor: Colors.darkCard,
    borderRadius: Radii.xl,
    padding: 16,
    marginBottom: 14,
  },
  proTop: { alignItems: 'center', marginBottom: 12, gap: 10 },
  proLabel: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },
  proPlanName: { fontSize: 18, color: '#FFFFFF', fontWeight: '800', marginTop: 2 },
  proBtns: { gap: 8 },
  proActionBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 11,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  proActionText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 12,
    ...Shadows.card,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: 10 },
  toggleRow: { gap: 10 },
  toggleChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  toggleChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  toggleText: { fontSize: 13, fontWeight: '700', color: Colors.text },
  toggleTextActive: { color: '#FFFFFF' },

  currencyGrid: { flexWrap: 'wrap', gap: 8 },
  currencyChip: {
    width: '31%',
    paddingVertical: 10,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  currencyCode: { fontSize: 13, fontWeight: '800', color: Colors.text },
  currencySym: { fontSize: 10, color: Colors.textSecondary, marginTop: 2 },

  label: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary, marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: Colors.text,
  },
  saveBtn: {
    marginTop: 14,
    backgroundColor: Colors.primary,
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },

  listRow: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceAlt,
  },
  listText: { flex: 1, fontSize: 14, fontWeight: '700', color: Colors.text },

  aboutCard: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    padding: 14,
    marginBottom: 10,
  },
  aboutTitle: { fontSize: 14, fontWeight: '800', color: Colors.primaryDark, marginBottom: 4 },
  aboutRowLabel: { fontSize: 13, fontWeight: '700', color: Colors.primaryDark },
  aboutRowValue: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  aboutMeta: {
    marginTop: 8,
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontWeight: '600',
  },
});
