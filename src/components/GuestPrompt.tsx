import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors } from '../theme';
import { AuthService } from '../services/authService';
import { googleConfig } from '../config/authConfig';
import { Platform } from 'react-native';
import { useGlobalToast } from '../contexts/ToastContext';

interface GuestPromptProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  showFeatures?: boolean;
  features?: Array<{
    icon: keyof typeof Ionicons.glyphMap;
    text: string;
  }>;
}

const GuestPrompt: React.FC<GuestPromptProps> = ({
  icon = 'person-outline',
  title,
  subtitle,
  showFeatures = false,
  features = []
}) => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { showError } = useGlobalToast();
  const hasGoogle = Platform.select({
    web: Boolean(googleConfig.webClientId),
    default: Boolean(
      googleConfig.androidClientId ||
      googleConfig.iosClientId ||
      googleConfig.expoClientId
    ),
  });

  const defaultFeatures = [
    { icon: 'ticket' as const, text: 'Publiez vos billets' },
    { icon: 'swap-horizontal' as const, text: 'Échangez avec d\'autres fans' },
    { icon: 'star' as const, text: 'Construisez votre réputation' },
    { icon: 'notifications' as const, text: 'Recevez des notifications' },
  ];

  const displayFeatures = features.length > 0 ? features : defaultFeatures;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name={icon} size={80} color={colors.border} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      
      {showFeatures && (
        <View style={styles.features}>
          {displayFeatures.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <Ionicons name={feature.icon} size={20} color={colors.primary} />
              <Text style={styles.featureText}>{feature.text}</Text>
            </View>
          ))}
        </View>
      )}
      
      <View style={styles.actions}>
        <TouchableOpacity 
          style={styles.primaryButton} 
          onPress={() => navigation.navigate('Login')}
        >
          <Ionicons name="log-in" size={20} color="white" />
          <Text style={styles.primaryButtonText}>Se connecter</Text>
        </TouchableOpacity>

        {hasGoogle ? (
          <TouchableOpacity 
            style={styles.googleButton}
            onPress={async () => {
              console.log('[GuestPrompt] Google button clicked');
              const res = await AuthService.signInWithGoogle();
              console.log('[GuestPrompt] AuthService.signInWithGoogle returned:', res);
              if (!res.success) {
                showError(res.error || 'Connexion Google indisponible');
                return;
              }
              try { (navigation as any).reset({ index: 0, routes: [{ name: 'Main' }] }); } catch {}
            }}
          >
            <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
            <Text style={styles.googleButtonText}>Continuer avec Google</Text>
          </TouchableOpacity>
        ) : null}
        
        <TouchableOpacity 
          style={styles.secondaryButton} 
          onPress={() => navigation.navigate('Register')}
        >
          <Text style={styles.secondaryButtonText}>Créer un compte</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.tertiaryButton} 
          onPress={() => navigation.navigate('Search')}
        >
          <Text style={styles.tertiaryButtonText}>Continuer en tant qu'invité</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: colors.background,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginTop: 20,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  features: {
    marginBottom: 40,
    width: '100%',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  featureText: {
    fontSize: 16,
    color: colors.textPrimary,
    marginLeft: 15,
  },
  actions: {
    width: '100%',
    gap: 15,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    minWidth: 200,
    alignSelf: 'center',
  },
  primaryButtonText: {
    color: 'white',
    marginLeft: 8,
    fontSize: 16,
    fontWeight: 'bold',
  },
  googleButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 13,
    borderRadius: 10,
    minWidth: 200,
    alignSelf: 'center',
    gap: 8,
  },
  googleButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.primary,
    padding: 15,
    borderRadius: 10,
    minWidth: 200,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  tertiaryButton: {
    backgroundColor: 'transparent',
    padding: 10,
    marginTop: 20,
    alignSelf: 'center',
  },
  tertiaryButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});

export default GuestPrompt;