import { useEffect } from 'react';
import { useAuth } from './useAuth';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { Alert } from 'react-native';
import { RootStackParamList } from '../navigation/AppNavigator';

interface UseAuthRequiredOptions {
  redirectOnUnauthenticated?: boolean;
  showAlert?: boolean;
  alertTitle?: string;
  alertMessage?: string;
  allowGuestAccess?: boolean;
}

/**
 * Hook pour gérer l'authentification requise dans les écrans
 * @param options Options de configuration
 * @returns L'état d'authentification et les fonctions utilitaires
 */
export const useAuthRequired = (options: UseAuthRequiredOptions = {}) => {
  const {
    redirectOnUnauthenticated = false,
    showAlert = false,
    alertTitle = 'Connexion requise',
    alertMessage = 'Vous devez être connecté pour accéder à cette fonctionnalité.',
    allowGuestAccess = true,
  } = options;

  const { user, loading } = useAuth();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const isAuthenticated = !!user;
  const isGuest = !user && !loading;

  useEffect(() => {
    if (loading) return; // Attendre que l'état d'auth soit chargé

    if (!user && !allowGuestAccess) {
      if (showAlert) {
        Alert.alert(
          alertTitle,
          alertMessage,
          [
            { text: 'Annuler', onPress: () => navigation.goBack() },
            { text: 'Se connecter', onPress: () => navigation.navigate('Login') }
          ]
        );
      } else if (redirectOnUnauthenticated) {
        navigation.navigate('Login');
      }
    }
  }, [user, loading, navigation, showAlert, redirectOnUnauthenticated, allowGuestAccess, alertTitle, alertMessage]);

  const requireAuth = (action: () => void, altAction?: () => void) => {
    if (user) {
      action();
    } else {
      if (altAction) {
        altAction();
      } else {
        Alert.alert(
          'Connexion requise',
          'Vous devez être connecté pour effectuer cette action.',
          [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Se connecter', onPress: () => navigation.navigate('Login') }
          ]
        );
      }
    }
  };

  const navigateToAuth = (screen: 'Login' | 'Register' = 'Login') => {
    navigation.navigate(screen);
  };

  return {
    user,
    loading,
    isAuthenticated,
    isGuest,
    requireAuth,
    navigateToAuth,
  };
};

export default useAuthRequired;