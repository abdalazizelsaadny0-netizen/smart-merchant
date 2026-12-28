import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Colors, Radii } from '../theme';

const SUPPORT_EMAIL = 'abdalazizelsaadny0@gmail.com';

export const PaywallModal: React.FC = () => {
  const {
    paywallVisible,
    closePaywall,
    settings,
    lang,
    isRtl,
    t,
    deactivateProDemo,
  } = useApp();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('annual');

  const handleSubscribe = async () => {
    const planLabel = selectedPlan === 'annual' ? t.paywall.annual : t.paywall.monthly;
    const shopLabel = settings.shopName || t.appName;
    const subject = encodeURIComponent(
      lang === 'ar'
        ? `طلب تفعيل التاجر الذكي PRO — ${planLabel}`
        : `Smart Merchant PRO Request — ${planLabel}`
    );
    const body = encodeURIComponent(
      lang === 'ar'
        ? `مرحباً، أرغب في تفعيل باقة التاجر الذكي PRO.\nالباقة: ${planLabel}\nاسم المتجر: ${shopLabel}`
        : `Hi, I would like to activate Smart Merchant PRO.\nPlan: ${planLabel}\nShop: ${shopLabel}`
    );
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`);
    } catch {
      await Clipboard.setStringAsync(SUPPORT_EMAIL);
    }
    Alert.alert(t.paywall.badge, t.paywall.activatedMsg);
    closePaywall();
  };

  const handleRestoreFree = async () => {
    await deactivateProDemo();
    closePaywall();
  };

  return (
    <Modal visible={paywallVisible} animationType="slide" transparent onRequestClose={closePaywall}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <TouchableOpacity
            style={[styles.closeBtn, isRtl ? { left: 16 } : { right: 16 }]}
            onPress={closePaywall}
          >
            <Ionicons name="close" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <View style={styles.heroIcon}>
              <Ionicons name="sparkles" size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.badge}>{t.paywall.badge}</Text>
            <Text style={styles.title}>{t.paywall.title}</Text>
            <Text style={styles.subtitle}>{t.paywall.subtitle}</Text>

            <View style={[styles.planRow, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
              <TouchableOpacity
                style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardActive]}
                onPress={() => setSelectedPlan('monthly')}
                activeOpacity={0.85}
              >
                <Text style={styles.planName}>{t.paywall.monthly}</Text>
                <Text style={styles.planPrice}>{t.paywall.monthlyPrice}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.planCard, selectedPlan === 'annual' && styles.planCardActive]}
                onPress={() => setSelectedPlan('annual')}
                activeOpacity={0.85}
              >
                <View style={styles.saveTag}>
                  <Text style={styles.saveTagText}>-40%</Text>
                </View>
                <Text style={styles.planName}>{t.paywall.annual}</Text>
                <Text style={styles.planPrice}>{t.paywall.annualPrice}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.globalHint}>{t.paywall.globalHint}</Text>

            <View style={styles.featuresBox}>
              {t.paywall.features.map((feat, idx) => (
                <View
                  key={idx}
                  style={[styles.featureRow, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}
                >
                  <Ionicons name="checkmark-circle" size={20} color={Colors.income} />
                  <Text style={[styles.featureText, { textAlign: isRtl ? 'right' : 'left' }]}>
                    {feat}
                  </Text>
                </View>
              ))}
            </View>

            <TouchableOpacity style={styles.subscribeBtn} onPress={handleSubscribe} activeOpacity={0.88}>
              <Ionicons name="diamond" size={18} color="#FFFFFF" />
              <Text style={styles.subscribeText}>{t.paywall.subscribeBtn}</Text>
            </TouchableOpacity>

            {settings.isPro && (
              <TouchableOpacity style={styles.restoreBtn} onPress={handleRestoreFree}>
                <Text style={styles.restoreText}>{t.paywall.restoreBtn}</Text>
              </TouchableOpacity>
            )}

            <Text style={styles.disclaimer}>{t.paywall.disclaimer}</Text>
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
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    maxHeight: '90%',
    paddingTop: 22,
    paddingBottom: 26,
    paddingHorizontal: 20,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    zIndex: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 16,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  badge: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.proGold,
    backgroundColor: Colors.proGoldLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    overflow: 'hidden',
    marginBottom: 8,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  planRow: {
    width: '100%',
    gap: 10,
    marginBottom: 8,
  },
  planCard: {
    flex: 1,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    position: 'relative',
  },
  planCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  saveTag: {
    position: 'absolute',
    top: -10,
    backgroundColor: Colors.proGold,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  saveTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  planName: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 4,
    textAlign: 'center',
  },
  planPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  globalHint: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: 16,
  },
  featuresBox: {
    width: '100%',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radii.md,
    padding: 14,
    gap: 10,
    marginBottom: 18,
  },
  featureRow: {
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  subscribeBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    borderRadius: Radii.md,
    marginBottom: 10,
  },
  subscribeText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  restoreBtn: {
    paddingVertical: 8,
    marginBottom: 6,
  },
  restoreText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  disclaimer: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 16,
    marginTop: 6,
  },
});
