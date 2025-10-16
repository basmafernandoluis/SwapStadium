import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Modal
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';
import { useGlobalToast } from '../../contexts/ToastContext';
import { colors } from '../../theme';
import { AuthService } from '../../services/authService';
import { googleConfig, logGoogleConfig } from '../../config/authConfig';
import SwapStadiumLogo from '../../components/SwapStadiumLogo';

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [acceptTermsForGoogle, setAcceptTermsForGoogle] = useState(false);
  
  const navigation = useNavigation();
  const { signIn } = useAuth();
  const { t } = useTranslation();
  const { showSuccess, showError } = useGlobalToast();
  const hasGoogle = Platform.select({
    web: Boolean(googleConfig.webClientId),
    default: Boolean(
      googleConfig.androidClientId ||
      googleConfig.iosClientId ||
      googleConfig.expoClientId
    ),
  });

  const handleLogin = async () => {
    if (!email || !password) {
      showError('Veuillez remplir tous les champs');
      return;
    }

    if (!email.includes('@')) {
      showError('Adresse email invalide');
      return;
    }

    try {
      setLoading(true);
      await signIn(email, password);
      showSuccess('Connexion réussie ! Bienvenue sur SwapStadium 🏟️');
      // Nettoyer l'historique et aller aux onglets (évite de revenir sur Login après déconnexion)
      try {
        (navigation as any).reset({ index: 0, routes: [{ name: 'Main' }] });
      } catch {}
    } catch (error: any) {
      console.error('Erreur de connexion détaillée:', error);
      let errorMessage = 'Erreur de connexion';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'Aucun compte trouvé avec cette adresse email.';
      } else if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errorMessage = 'Mot de passe incorrect.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Adresse email invalide.';
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'Ce compte a été désactivé.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Erreur de connexion. Vérifiez votre connexion internet.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Trop de tentatives. Réessayez plus tard.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('[LoginScreen] Mounted');
    logGoogleConfig();
  }, []);

  const handleGoogle = async () => {
    try {
      setLoading(true);
      console.log('[LoginScreen] Google button clicked');
      const res = await AuthService.signInWithGoogle();
      console.log('[LoginScreen] AuthService.signInWithGoogle returned:', res);
      
      if (res.success) {
        if (res.isNewUser) {
          // Nouvel utilisateur : afficher la modal CGU
          console.log('[LoginScreen] New user detected, showing terms modal');
          setLoading(false);
          setShowTermsModal(true);
        } else {
          // Utilisateur existant : vérifier s'il a accepté les CGU
          const userDoc = await AuthService.getUserProfile(res.user!.uid);
          if (userDoc?.termsAccepted) {
            // CGU déjà acceptées : connexion directe
            console.log('[LoginScreen] Existing user with accepted terms, signing in directly');
            showSuccess('Connexion réussie avec Google');
            try { (navigation as any).reset({ index: 0, routes: [{ name: 'Main' }] }); } catch {}
          } else {
            // Utilisateur existant mais CGU non acceptées : afficher la modal
            console.log('[LoginScreen] Existing user without accepted terms, showing terms modal');
            setLoading(false);
            setShowTermsModal(true);
          }
        }
      } else {
        showError(res.error || 'Connexion Google échouée');
      }
    } catch (error) {
      console.error('[LoginScreen] Google auth error:', error);
      showError('Erreur lors de la connexion Google');
    } finally {
      if (!showTermsModal) {
        setLoading(false);
      }
    }
  };

  const proceedWithGoogleAuth = async () => {
    if (!acceptTermsForGoogle) {
      showError('Vous devez accepter les conditions d\'utilisation pour continuer');
      return;
    }

    try {
      setLoading(true);
      setShowTermsModal(false);
      console.log('[LoginScreen] Proceeding after terms acceptance');
      
      // L'utilisateur est déjà connecté via Google, juste marquer les CGU comme acceptées
      const currentUser = AuthService.getCurrentUser();
      if (currentUser) {
        await AuthService.acceptTermsForUser(currentUser.uid);
        console.log('[LoginScreen] Terms accepted for user:', currentUser.uid);
        
        showSuccess('Bienvenue ! Conditions acceptées.');
        try { (navigation as any).reset({ index: 0, routes: [{ name: 'Main' }] }); } catch {}
      } else {
        // Cas improbable : utilisateur non connecté
        showError('Erreur : utilisateur non connecté');
        setShowTermsModal(true);
      }
    } catch (error) {
      console.error('[LoginScreen] Error accepting terms:', error);
      showError('Erreur lors de l\'acceptation des conditions');
      setShowTermsModal(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <SwapStadiumLogo size={80} color={colors.primary} />
            <Text style={styles.appName}>{t('common.appName')}</Text>
            <Text style={styles.subtitle}>Échangez vos billets de football</Text>
          </View>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, styles.passwordInput]}
              placeholder={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeIcon}
            >
              <Ionicons 
                name={showPassword ? "eye-outline" : "eye-off-outline"} 
                size={20} 
                color={colors.textSecondary} 
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.loginButton, loading && styles.disabledButton]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.loginButtonText}>
              {loading ? t('common.loading') : t('auth.signIn')}
            </Text>
          </TouchableOpacity>

          {hasGoogle ? (
            <TouchableOpacity
              style={styles.googleButton}
              onPress={handleGoogle}
              disabled={loading}
            >
              <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
              <Text style={styles.googleButtonText}>Continuer avec Google</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => navigation.navigate('Register' as never)}
          >
            <Text style={styles.linkText}>
              {t('auth.noAccount')} <Text style={styles.linkTextBold}>{t('auth.createAccount')}</Text>
            </Text>
          </TouchableOpacity>

          {/* Liens de test retirés en production */}
        </View>

        {/* Avertissements de sécurité */}
        <View style={styles.warningsContainer}>
          <View style={styles.warningBox}>
            <Ionicons name="warning" size={20} color={colors.warning} />
            <Text style={styles.warningText}>
              {t('warnings.noFinancialTransaction')}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Modal CGU pour Google */}
      <Modal
        visible={showTermsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowTermsModal(false);
          setAcceptTermsForGoogle(false);
          setLoading(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Conditions d'utilisation</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowTermsModal(false);
                  setAcceptTermsForGoogle(false);
                  setLoading(false);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <Text style={styles.modalText}>
                Pour continuer avec Google, vous devez accepter les conditions d'utilisation de SwapStadium.
              </Text>
              
              <View style={styles.modalTermsHighlight}>
                <Text style={styles.modalTermsTitle}>Points importants :</Text>
                <Text style={styles.modalTermsPoint}>• Échanges sécurisés entre supporters</Text>
                <Text style={styles.modalTermsPoint}>• Rencontres en lieux publics recommandées</Text>
                <Text style={styles.modalTermsPoint}>• Vérification des billets avant échange</Text>
                <Text style={styles.modalTermsPoint}>• Respect de la communauté</Text>
              </View>

              <TouchableOpacity
                style={styles.modalTermsContainer}
                onPress={() => setAcceptTermsForGoogle(!acceptTermsForGoogle)}
              >
                <Ionicons 
                  name={acceptTermsForGoogle ? "checkbox" : "checkbox-outline"} 
                  size={20} 
                  color={colors.primary} 
                />
                <Text style={styles.modalTermsText}>
                  J'accepte les conditions d'utilisation et la politique de confidentialité
                </Text>
              </TouchableOpacity>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalSecondaryButton}
                  onPress={() => navigation.navigate('Terms' as never)}
                >
                  <Text style={styles.modalSecondaryButtonText}>Lire les CGU</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.modalPrimaryButton,
                    !acceptTermsForGoogle && styles.modalDisabledButton
                  ]}
                  onPress={proceedWithGoogleAuth}
                  disabled={!acceptTermsForGoogle || loading}
                >
                  <Text style={[
                    styles.modalPrimaryButtonText,
                    !acceptTermsForGoogle && styles.modalDisabledButtonText
                  ]}>
                    {loading ? 'Connexion...' : 'Continuer avec Google'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
    marginTop: 10,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 5,
    textAlign: 'center',
  },
  form: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 15,
    paddingHorizontal: 15,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
  },
  passwordInput: {
    paddingRight: 40,
  },
  eyeIcon: {
    position: 'absolute',
    right: 15,
  },
  loginButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  disabledButton: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  googleButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingVertical: 13,
    paddingHorizontal: 15,
    alignItems: 'center',
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  googleButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  linkButton: {
    alignItems: 'center',
    marginTop: 20,
  },
  linkText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  linkTextBold: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  warningsContainer: {
    marginTop: 30,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
  },
  warningText: {
    flex: 1,
    marginLeft: 10,
    color: colors.warning,
    fontSize: 12,
    fontWeight: '500',
  },
  // Styles pour la modal CGU
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: colors.surface,
    borderRadius: 15,
    width: '100%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
  },
  modalText: {
    fontSize: 16,
    color: colors.textPrimary,
    lineHeight: 24,
    marginBottom: 20,
  },
  modalTermsHighlight: {
    backgroundColor: colors.background,
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  modalTermsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  modalTermsPoint: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 5,
  },
  modalTermsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    padding: 15,
    backgroundColor: colors.background,
    borderRadius: 10,
  },
  modalTermsText: {
    marginLeft: 12,
    fontSize: 14,
    color: colors.textPrimary,
    flex: 1,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalSecondaryButton: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
  },
  modalSecondaryButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  modalPrimaryButton: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
  },
  modalPrimaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalDisabledButton: {
    backgroundColor: colors.textSecondary,
    opacity: 0.6,
  },
  modalDisabledButtonText: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
});

export default LoginScreen;
