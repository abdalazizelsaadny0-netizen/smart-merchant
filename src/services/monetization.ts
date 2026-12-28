import { Platform } from 'react-native';

/**
 * Monetization Configuration — Ready for Google Play / App Store Launch
 *
 * How to go live with real revenue:
 * 1. Install `react-native-google-mobile-ads` and `react-native-purchases` (RevenueCat).
 * 2. Create an EAS Development Build (`eas build --profile development --platform android`).
 *    (Expo Go cannot run native AdMob or Billing SDKs, so test placeholders show here safely.)
 * 3. Replace the test IDs below with your real AdMob & RevenueCat keys via `.env`.
 */
export const MONETIZATION_CONFIG = {
  freeDailyAiLimit: 5,
  rewardedAdAiBonus: 3,
  // Set to true only after real Google AdMob RewardedAd SDK is integrated
  rewardedAdsEnabled: false,

  // Official Google AdMob TEST unit IDs (safe during dev — replace before publishing!)
  adMob: {
    bannerUnitId:
      Platform.select({
        ios: process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS || 'ca-app-pub-3940256099942544/2934735716',
        android: process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID || 'ca-app-pub-3940256099942544/6300978111',
        default: 'demo-banner',
      }) || 'demo-banner',
    rewardedUnitId:
      Platform.select({
        ios: process.env.EXPO_PUBLIC_ADMOB_REWARDED_IOS || 'ca-app-pub-3940256099942544/1712485313',
        android: process.env.EXPO_PUBLIC_ADMOB_REWARDED_ANDROID || 'ca-app-pub-3940256099942544/5224354917',
        default: 'demo-rewarded',
      }) || 'demo-rewarded',
  },

  revenueCat: {
    entitlementId: 'pro',
    offeringMonthlyId: 'smart_merchant_monthly',
    offeringAnnualId: 'smart_merchant_annual',
    apiKey: Platform.select({
      ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '',
      android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '',
      default: '',
    }),
  },

  // Suggested localized pricing strategy
  pricingGuide: {
    egypt: { monthlyEgp: 99, annualEgp: 699 },
    gulf: { monthlySar: 19, annualSar: 149 },
    global: { monthlyUsd: 3.99, annualUsd: 29.99 },
  },
};

export function getRemainingAiQuota(dailyUsed: number, dailyBonus: number, isPro: boolean): number {
  if (isPro) return 9999;
  const effectiveBonus = MONETIZATION_CONFIG.rewardedAdsEnabled ? dailyBonus : 0;
  const totalAllowed = MONETIZATION_CONFIG.freeDailyAiLimit + effectiveBonus;
  return Math.max(0, totalAllowed - dailyUsed);
}
