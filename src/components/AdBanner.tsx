import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { Colors, Radii } from '../theme';

/**
 * AdMob Banner slot.
 * Auto-hides when settings.isPro === true.
 * In an EAS native production build, swap this placeholder View for:
 * `<BannerAd unitId={MONETIZATION_CONFIG.adMob.bannerUnitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />`
 */
export const AdBanner: React.FC = () => {
  const { settings, isRtl, t, openPaywall } = useApp();

  if (settings.isPro) return null;

  return (
    <View style={[styles.container, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
      <View style={styles.iconBox}>
        <Ionicons name="megaphone-outline" size={18} color={Colors.proGold} />
      </View>
      <View style={[styles.textWrap, { alignItems: isRtl ? 'flex-end' : 'flex-start' }]}>
        <View style={[styles.topRow, { flexDirection: isRtl ? 'row-reverse' : 'row' }]}>
          <Text style={styles.badge}>{t.adBanner.label}</Text>
          <Text style={styles.title} numberOfLines={1}>
            {t.adBanner.title}
          </Text>
        </View>
        <Text style={[styles.subtitle, { textAlign: isRtl ? 'right' : 'left' }]} numberOfLines={2}>
          {t.adBanner.subtitle}
        </Text>
      </View>
      <TouchableOpacity style={styles.cta} onPress={openPaywall} activeOpacity={0.8}>
        <Text style={styles.ctaText}>{t.adBanner.cta}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginVertical: 10,
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  topRow: {
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    fontSize: 9,
    fontWeight: '700',
    color: '#92400E',
    backgroundColor: '#FDE68A',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 10,
    color: Colors.textSecondary,
  },
  cta: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: '#FCD34D',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  ctaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
});
