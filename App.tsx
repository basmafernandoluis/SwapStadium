import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/hooks/useAuth';
import { ToastProvider } from './src/contexts/ToastContext';
import { ErrorProvider } from './src/contexts/ErrorContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import * as WebBrowser from 'expo-web-browser';

// Entrée unique de l'application utilisant désormais le TabNavigator
// (inclut l'onglet "Billets" via PublicTicketsScreen)
export default function App() {
  useEffect(() => {
    WebBrowser.warmUpAsync();
    return () => {
      WebBrowser.coolDownAsync();
    };
  }, []);
  // Startup preflight diagnostics to catch invalid component types at runtime
  try {
    const types = {
      AppNavigator: typeof AppNavigator,
      AuthProvider: typeof AuthProvider,
      ErrorProvider: typeof ErrorProvider,
      SafeAreaProvider: typeof SafeAreaProvider,
      ToastProvider: typeof ToastProvider,
    } as const;
    console.log('[Startup] Provider types:', JSON.stringify(types));
  } catch {}

  // Optional debug: allow bypassing SafeAreaProvider if env flag is set to isolate crashes
  const BypassSafeArea = (process.env.EXPO_PUBLIC_SAFEAREA_DEBUG === '1');
  const InnerTree = (
    <ErrorProvider>
      <AuthProvider>
        <ToastProvider>
          <AppNavigator />
        </ToastProvider>
      </AuthProvider>
    </ErrorProvider>
  );

  if (BypassSafeArea) {
    console.warn('[Startup] Bypassing SafeAreaProvider due to EXPO_PUBLIC_SAFEAREA_DEBUG=1');
    return (
      <>
        {InnerTree}
        <StatusBar style="auto" />
      </>
    );
  }

  return (
    <SafeAreaProvider>
      {InnerTree}
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}
