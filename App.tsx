import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context/AppContext';
import { TabKey } from './src/types';
import { Colors, Shadows } from './src/theme';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { LedgerScreen } from './src/screens/LedgerScreen';
import { AiAssistantScreen } from './src/screens/AiAssistantScreen';
import { PricingScreen } from './src/screens/PricingScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TransactionModal } from './src/components/TransactionModal';
import { InvoiceModal } from './src/components/InvoiceModal';
import { PaywallModal } from './src/components/PaywallModal';

if (Platform.OS !== 'web') {
  void SplashScreen.preventAutoHideAsync().catch(() => {});
}

const TAB_ORDER: TabKey[] = ['dashboard', 'ledger', 'ai', 'pricing', 'settings'];

const TAB_ICONS: Record<TabKey, { active: keyof typeof Ionicons.glyphMap; idle: keyof typeof Ionicons.glyphMap }> = {
  dashboard: { active: 'home', idle: 'home-outline' },
  ledger: { active: 'book', idle: 'book-outline' },
  ai: { active: 'sparkles', idle: 'sparkles' },
  pricing: { active: 'calculator', idle: 'calculator-outline' },
  settings: { active: 'storefront', idle: 'storefront-outline' },
};

const MainShell: React.FC = () => {
  const { ready, activeTab, setActiveTab, isRtl, t } = useApp();

  useEffect(() => {
    if (ready && Platform.OS !== 'web') {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return (
      <View style={styles.splash}>
        <StatusBar style="light" />
        <Image
          source={require('./assets/splash-icon.png')}
          style={styles.splashLogo}
          resizeMode="contain"
        />
        <Text style={styles.splashTitle}>{t.appName}</Text>
        <Text style={styles.splashSubtitle}>{t.appSubtitle}</Text>
        <ActivityIndicator size="small" color="#FDE68A" style={{ marginTop: 22 }} />
      </View>
    );
  }

  const orderedTabs = isRtl ? [...TAB_ORDER].reverse() : TAB_ORDER;

  return (
    <SafeAreaView style={styles.safeOuter} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <View style={styles.phoneFrame}>
        <View style={styles.screenWrap}>
          {activeTab === 'dashboard' && <DashboardScreen />}
          {activeTab === 'ledger' && <LedgerScreen />}
          {activeTab === 'ai' && <AiAssistantScreen />}
          {activeTab === 'pricing' && <PricingScreen />}
          {activeTab === 'settings' && <SettingsScreen />}
        </View>

        {/* Bottom Navigation Bar */}
        <SafeAreaView edges={['bottom']} style={styles.tabBarOuter}>
          <View style={styles.tabBar}>
            {orderedTabs.map((key) => {
              const active = activeTab === key;
              const isAi = key === 'ai';
              if (isAi) {
                return (
                  <TouchableOpacity
                    key={key}
                    style={styles.aiTabWrap}
                    onPress={() => setActiveTab('ai')}
                    activeOpacity={0.88}
                  >
                    <View style={[styles.aiFab, active && styles.aiFabActive]}>
                      <Ionicons name="sparkles" size={24} color="#FFFFFF" />
                    </View>
                    <Text style={[styles.tabLabel, active && styles.tabLabelAi]}>
                      {t.tabs.ai}
                    </Text>
                  </TouchableOpacity>
                );
              }
              return (
                <TouchableOpacity
                  key={key}
                  style={styles.tabBtn}
                  onPress={() => setActiveTab(key)}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name={active ? TAB_ICONS[key].active : TAB_ICONS[key].idle}
                    size={22}
                    color={active ? Colors.primary : Colors.textMuted}
                  />
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>
                    {t.tabs[key]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SafeAreaView>

        {/* Global Modals */}
        <TransactionModal />
        <InvoiceModal />
        <PaywallModal />
      </View>
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
  },
  splashLogo: {
    width: 150,
    height: 150,
    marginBottom: 14,
  },
  splashTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  splashSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CCFBF1',
    marginTop: 6,
    textAlign: 'center',
  },
  safeOuter: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E2E8F0' : Colors.bg,
    alignItems: 'center',
  },
  phoneFrame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 460 : undefined,
    backgroundColor: Colors.bg,
    position: 'relative',
    overflow: 'hidden',
  },
  screenWrap: {
    flex: 1,
  },
  tabBarOuter: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingBottom: 6,
    paddingHorizontal: 6,
    backgroundColor: Colors.surface,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  tabLabelActive: {
    color: Colors.primary,
  },
  tabLabelAi: {
    color: Colors.accent,
  },
  aiTabWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    gap: 3,
  },
  aiFab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.surface,
    ...Shadows.floating,
  },
  aiFabActive: {
    backgroundColor: Colors.primary,
  },
});
