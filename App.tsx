import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/hooks/useAuth';
import { ToastProvider } from './src/contexts/ToastContext';
import { ErrorProvider } from './src/contexts/ErrorContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import ErrorBoundary from './src/components/ErrorBoundary';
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
  return (
    <SafeAreaProvider>
      <ErrorProvider>
        <AuthProvider>
          <ToastProvider>
            <ErrorBoundary>
              <AppNavigator />
            </ErrorBoundary>
          </ToastProvider>
        </AuthProvider>
      </ErrorProvider>
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}
