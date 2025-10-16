import firebase from 'firebase/app';
import { auth, firestore } from './firebase';
import { Platform } from 'react-native';
import { googleConfig } from '../config/authConfig';

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  phone?: string;
  whatsapp?: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
  isNewUser?: boolean; // Nouveau champ pour identifier les nouveaux utilisateurs
}

export interface UserProfile {
  uid: string;
  email: string;
  termsAccepted: boolean;
}

export class AuthService {
  // Obtenir les informations utilisateur Google sans se connecter (pour vérifier s'il existe)
  static async getGoogleUserInfo(): Promise<{ email?: string; exists?: boolean; error?: string }> {
    try {
      // Lazy-load Expo modules to avoid crashing before a native rebuild
      const { makeRedirectUri, ResponseType, AuthRequest } = await import('expo-auth-session');
      const WebBrowser: any = await import('expo-web-browser');
      const Constants = (await import('expo-constants')).default;
      const AuthSession = await import('expo-auth-session');
      
      // Configure discovery endpoints
      const discovery = {
        authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenEndpoint: 'https://www.googleapis.com/oauth2/v4/token',
        revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
      };

      const isExpoGo = (Constants?.appOwnership === 'expo');
      const forceProxy = (process.env.EXPO_PUBLIC_AUTH_DEBUG_PROXY === '1');
      const shouldUseProxy = Platform.OS === 'android' ? false : (isExpoGo || forceProxy);
      
      const expoOwner = (Constants as any)?.expoConfig?.owner || process.env.EXPO_PUBLIC_EXPO_OWNER;
      const expoSlug = (Constants as any)?.expoConfig?.slug || 'SwapStadium';
      const projectNameForProxy = expoOwner ? `@${expoOwner}/${expoSlug}` : undefined;
      
      const nativeClientId = Platform.OS === 'android' ? googleConfig.androidClientId : googleConfig.iosClientId;
      const clientId = shouldUseProxy
        ? (googleConfig.webClientId || googleConfig.expoClientId)
        : (nativeClientId || googleConfig.webClientId);
      
      if (!clientId) {
        return { error: 'Google OAuth non configuré' };
      }

      try { WebBrowser.maybeCompleteAuthSession?.(); } catch {}

      let redirectUri: string;
      if (shouldUseProxy) {
        redirectUri = (makeRedirectUri as any)({ useProxy: true, projectNameForProxy });
      } else {
        const clientIdWithoutDomain = clientId?.split('.')[0];
        redirectUri = `com.googleusercontent.apps.${clientIdWithoutDomain}:/oauth2redirect/google`;
      }

      // Obtenir l'email sans créer de session Firebase
      let idToken: string | undefined;
      if (shouldUseProxy) {
        const nonce = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
        const implicitReq = new AuthRequest({
          clientId,
          redirectUri,
          responseType: ResponseType.IdToken,
          scopes: ['openid', 'profile', 'email'],
          usePKCE: false,
          extraParams: { prompt: 'select_account', nonce },
        });
        
        const implicitRes = await (implicitReq as any).promptAsync(discovery, { useProxy: true, projectNameForProxy });
        if (implicitRes?.type === 'success' && (implicitRes as any)?.params?.id_token) {
          idToken = (implicitRes as any).params.id_token as string;
        } else if (implicitRes?.type === 'dismiss' || implicitRes?.type === 'cancel') {
          return { error: 'Connexion annulée' };
        }
      } else {
        const codeRequest = new AuthRequest({
          clientId,
          redirectUri,
          responseType: ResponseType.Code,
          scopes: ['openid', 'profile', 'email'],
          usePKCE: true,
          extraParams: { prompt: 'select_account' },
        });
        
        const codeResult = await (codeRequest as any).promptAsync(discovery, { useProxy: false });
        if (codeResult?.type !== 'success' || !codeResult.params?.code) {
          if (codeResult?.type === 'dismiss' || codeResult?.type === 'cancel') {
            return { error: 'Connexion annulée' };
          }
          return { error: 'Échec d\'obtention du code' };
        }
        
        const code = codeResult.params.code as string;
        const tokenResponse = await (AuthSession as any).exchangeCodeAsync(
          {
            clientId,
            code,
            redirectUri,
            extraParams: { code_verifier: (codeRequest as any).codeVerifier },
          },
          { tokenEndpoint: discovery.tokenEndpoint }
        );
        idToken = tokenResponse?.idToken || (tokenResponse?.id_token as string | undefined);
      }

      if (!idToken) {
        return { error: 'Token manquant' };
      }

      // Décoder le token pour obtenir l'email
      const payload = JSON.parse(atob(idToken.split('.')[1]));
      const email = payload.email;
      
      if (!email) {
        return { error: 'Email manquant dans le token' };
      }

      // Vérifier si cet utilisateur existe déjà
      const methods = await auth.fetchSignInMethodsForEmail(email);
      const exists = methods.includes('google.com');
      
      return { email, exists };
    } catch (error: any) {
      console.error('Error getting Google user info:', error);
      return { error: 'Erreur lors de la vérification' };
    }
  }

  // Google Sign-In via Expo AuthSession (uses Google OAuth directly then Firebase credential)
    static async signInWithGoogle(): Promise<AuthResult> {
    try {
      // Lazy-load Expo modules to avoid crashing before a native rebuild
      const { makeRedirectUri, ResponseType, AuthRequest } = await import('expo-auth-session');
      const WebBrowser: any = await import('expo-web-browser');
  const Constants = (await import('expo-constants')).default;
      const AuthSession = await import('expo-auth-session');
      console.log('[AuthService] Step 1: Modules loaded');

      // Configure discovery endpoints
      const discovery = {
        authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
        tokenEndpoint: 'https://www.googleapis.com/oauth2/v4/token',
        revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
      };

  const isExpoGo = (Constants?.appOwnership === 'expo');
  const forceProxy = (process.env.EXPO_PUBLIC_AUTH_DEBUG_PROXY === '1');
  // For Android development builds, always use native scheme (no proxy)
  const shouldUseProxy = Platform.OS === 'android' ? false : (isExpoGo || forceProxy);

      // Try to derive a stable project identifier for Expo proxy URIs
      const expoOwner = (Constants as any)?.expoConfig?.owner || process.env.EXPO_PUBLIC_EXPO_OWNER;
      const expoSlug = (Constants as any)?.expoConfig?.slug || 'SwapStadium';
      const projectNameForProxy = expoOwner ? `@${expoOwner}/${expoSlug}` : undefined;
      // Pick the appropriate client id per environment
      const nativeClientId = Platform.OS === 'android' ? googleConfig.androidClientId : googleConfig.iosClientId;
      const clientId = shouldUseProxy
        ? (googleConfig.webClientId || googleConfig.expoClientId)
        : (nativeClientId || googleConfig.webClientId);
      console.log('[AuthService] appOwnership =', Constants?.appOwnership, 'Platform =', Platform.OS);
      console.log('[AuthService] shouldUseProxy =', shouldUseProxy, 'forceProxy =', forceProxy);
      console.log('[AuthService] Using clientId =', clientId);
      if (!clientId) {
        return { success: false, error: 'Google OAuth non configuré. Ajoutez vos client IDs.' };
      }

      // Complete any pending auth sessions (safe to call in both native and Expo Go)
      try { WebBrowser.maybeCompleteAuthSession?.(); } catch {}

      // Redirect URI:
      // - Expo Go / Proxy: use the Expo proxy redirect (auth.expo.io). We also pass projectNameForProxy
      //   to avoid @anonymous redirects that don't match your GCP configuration.
      // - Native (Android/iOS): use Google-installed-app redirect of the form
      //   com.googleusercontent.apps.<client-id-without-domain>:/oauth2redirect/google
      let redirectUri: string;
      if (shouldUseProxy) {
        // Cast to any to support proxy options even if types don't declare them in this SDK version
        redirectUri = (makeRedirectUri as any)({ useProxy: true, projectNameForProxy });
      } else {
        // Use Google's standard installed-app redirect scheme for native Android
        const clientIdWithoutDomain = clientId?.split('.')[0]; // Get the numeric part before .apps.googleusercontent.com
        redirectUri = `com.googleusercontent.apps.${clientIdWithoutDomain}:/oauth2redirect/google`;
      }
  console.log('[AuthService] Using redirectUri =', redirectUri);
  console.log('[AuthService] Proxy context:', { isExpoGo, forceProxy, projectNameForProxy });
  console.log('[AuthService] Step 2: Request config ready');

      let idToken: string | undefined;
      if (shouldUseProxy) {
        // In proxy mode (Expo Go), prefer implicit id_token to avoid client_secret/token exchange issues on Web client.
        const nonce = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
        const implicitReq = new AuthRequest({
          clientId,
          redirectUri,
          responseType: ResponseType.IdToken,
          scopes: ['openid', 'profile', 'email'],
          usePKCE: false,
          extraParams: { prompt: 'select_account', nonce },
        });
        try {
          const previewUrl = await implicitReq.makeAuthUrlAsync(discovery as any);
          console.log('[AuthService] Auth URL (implicit id_token):', previewUrl, 'projectNameForProxy =', projectNameForProxy);
        } catch {}
        console.log('[AuthService] Step 3: Opening browser (proxy implicit)');
  const implicitRes = await (implicitReq as any).promptAsync(discovery, { useProxy: true, projectNameForProxy });
        console.log('[AuthService] Step 4: Browser returned (implicit) type =', implicitRes?.type);
        if (implicitRes?.type === 'success' && (implicitRes as any)?.params?.id_token) {
          idToken = (implicitRes as any).params.id_token as string;
          console.log('[AuthService] Step 5: Got id_token (proxy implicit)');
        } else if (implicitRes?.type === 'dismiss' || implicitRes?.type === 'cancel') {
          return { success: false, error: 'Connexion Google annulée' };
        } else {
          console.log('[AuthService] OAuth error (implicit):', implicitRes);
          return { success: false, error: 'Connexion Google échouée (implicit).' };
        }
      } else {
        // Native installed app: Authorization Code + PKCE
        const codeRequest = new AuthRequest({
          clientId,
          redirectUri,
          responseType: ResponseType.Code,
          scopes: ['openid', 'profile', 'email'],
          usePKCE: true,
          extraParams: { prompt: 'select_account' },
        });
        try {
          const previewUrl = await codeRequest.makeAuthUrlAsync(discovery as any);
          console.log('[AuthService] Auth URL (code):', previewUrl);
        } catch {}
        console.log('[AuthService] Step 3: Opening browser for Code + PKCE (native)');
  const codeResult = await (codeRequest as any).promptAsync(discovery, { useProxy: false });
        console.log('[AuthService] Step 4: Browser returned (code) type =', codeResult?.type);
        if (codeResult?.type === 'error') {
          console.log('[AuthService] OAuth error (code flow):', {
            error: (codeResult as any).error,
            errorCode: (codeResult as any).errorCode,
            params: (codeResult as any).params,
          });
        }
        if (codeResult?.type !== 'success' || !codeResult.params?.code) {
          if (codeResult?.type === 'dismiss' || codeResult?.type === 'cancel') {
            return { success: false, error: 'Connexion Google annulée' };
          }
          return { success: false, error: 'Connexion Google échouée (aucun code retourné).' };
        }
        const code = codeResult.params.code as string;
        console.log('[AuthService] Step 6: Exchanging code for tokens');
        const tokenResponse = await (AuthSession as any).exchangeCodeAsync(
          {
            clientId,
            code,
            redirectUri,
            // pass code_verifier for PKCE
            extraParams: { code_verifier: (codeRequest as any).codeVerifier },
          },
          { tokenEndpoint: discovery.tokenEndpoint }
        );
        idToken = tokenResponse?.idToken || (tokenResponse?.id_token as string | undefined);
        if (!idToken) {
          console.log('[AuthService] Token exchange response (no id_token):', tokenResponse);
          return { success: false, error: 'Connexion Google échouée. id_token manquant après échange du code.' };
        }
        console.log('[AuthService] Step 7: Got id_token after code exchange');
      }

            // At this point, we have a valid idToken
            console.log('[AuthService] Step 8: Signing in to Firebase with Google credential');
  const credential = (firebase.auth as any).GoogleAuthProvider.credential(idToken);
      const userCredential = await auth.signInWithCredential(credential);
      const firebaseUser = userCredential.user;
      if (!firebaseUser) return { success: false, error: 'Connexion Google échouée' };

      const user: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || undefined,
        photoURL: firebaseUser.photoURL || undefined,
      };

      // Vérifier si l'utilisateur existe déjà et déterminer s'il est nouveau
      let isNewUser = false;
      try {
        console.log('[AuthService] Step 9: Checking if user exists in Firestore');
        const userDoc = await firestore.collection('users').doc(firebaseUser.uid).get();
        isNewUser = !userDoc.exists;
        
        console.log('[AuthService] User exists:', userDoc.exists, 'isNewUser:', isNewUser);
        
        // Upsert profil minimal
        await firestore.collection('users').doc(user.uid).set({
          email: user.email,
          displayName: user.displayName || null,
          photoURL: user.photoURL || null,
          ...(isNewUser && { termsAccepted: false, createdAt: new Date() }) // Marquer les nouveaux utilisateurs
        }, { merge: true });
      } catch (error) {
        console.error('[AuthService] Error checking/creating user profile:', error);
      }
      
      console.log('[AuthService] Step 10: Success');
      return { success: true, user, isNewUser };
    } catch (error: any) {
      console.error('❌ AuthService - Erreur Google:', error);
      return { success: false, error: 'Erreur de connexion Google' };
    }
  }
  static async signIn(email: string, password: string): Promise<AuthResult> {
    try {
      console.log('🔥 AuthService - Début connexion:', { email });
      
      const userCredential = await auth.signInWithEmailAndPassword(email, password);
      const firebaseUser = userCredential.user;
      
      if (!firebaseUser) {
        return { success: false, error: 'Erreur lors de la connexion' };
      }
      
      console.log('✅ AuthService - Connexion réussie:', firebaseUser.uid);
      
      const user: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || undefined,
        photoURL: firebaseUser.photoURL || undefined,
      };

      // Upsert du profil minimal dans users/{uid} pour garantir la présence d'un email côté échanges
      try {
        await firestore.collection('users').doc(user.uid).set({
          email: user.email,
          displayName: user.displayName || null,
          photoURL: user.photoURL || null,
        }, { merge: true });
      } catch {}
      
      return { success: true, user };
    } catch (error: any) {
      console.error('❌ AuthService - Erreur lors de la connexion:', error);
      return { 
        success: false, 
        error: this.getErrorMessage(error.code) 
      };
    }
  }
  
  static async signUp(email: string, password: string, displayName?: string): Promise<AuthResult> {
    try {
      console.log('🔥 AuthService - Début inscription:', { email, displayName });
      
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      const firebaseUser = userCredential.user;
      
      if (!firebaseUser) {
        return { success: false, error: 'Erreur lors de la création du compte' };
      }
      
      // Mise à jour du profil si un nom est fourni
      if (displayName) {
        await firebaseUser.updateProfile({ displayName });
      }
      
      console.log('✅ AuthService - Inscription réussie:', firebaseUser.uid);
      
      const user: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || displayName,
        photoURL: firebaseUser.photoURL || undefined,
      };
      // Crée/merge un document profil utilisateur minimal
      try {
        await firestore.collection('users').doc(user.uid).set({
          email: user.email,
          displayName: user.displayName || null,
          photoURL: user.photoURL || null,
        }, { merge: true });
      } catch {}
      
      return { success: true, user };
    } catch (error: any) {
      console.error('❌ AuthService - Erreur lors de l\'inscription:', error);
      return { 
        success: false, 
        error: this.getErrorMessage(error.code) 
      };
    }
  }
  
  static async signOut(): Promise<AuthResult> {
    try {
      await auth.signOut();
      console.log('✅ AuthService - Déconnexion réussie');
      return { success: true };
    } catch (error: any) {
      console.error('❌ AuthService - Erreur lors de la déconnexion:', error);
      return { 
        success: false, 
        error: 'Erreur lors de la déconnexion' 
      };
    }
  }
  
  static getCurrentUser(): User | null {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return null;
    
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName: firebaseUser.displayName || undefined,
      photoURL: firebaseUser.photoURL || undefined,
    };
  }

  // Version asynchrone qui fusionne les données du doc Firestore users/{uid}
  static async getCurrentUserMerged(): Promise<User | null> {
    const base = this.getCurrentUser();
    if (!base) return null;
    try {
      const snap = await firestore.collection('users').doc(base.uid).get();
      const data = snap.exists ? (snap.data() as any) : {};
      return {
        ...base,
        displayName: data.displayName ?? base.displayName,
        photoURL: data.photoURL ?? base.photoURL,
        phone: data.phone ?? undefined,
        whatsapp: data.whatsapp ?? undefined,
      };
    } catch {
      return base;
    }
  }

  static async updateUserProfile(userId: string, updates: Partial<User>): Promise<void> {
    // Met à jour le profil dans users/{uid} (email affiché uniquement pour masquage côté échange)
    const allowed: any = {};
    if (typeof updates.displayName !== 'undefined') allowed.displayName = updates.displayName || null;
    if (typeof updates.photoURL !== 'undefined') allowed.photoURL = updates.photoURL || null;
    if (typeof updates.phone !== 'undefined') allowed.phone = updates.phone || null;
    if (typeof updates.whatsapp !== 'undefined') allowed.whatsapp = updates.whatsapp || null;
    try { await firestore.collection('users').doc(userId).set(allowed, { merge: true }); } catch {}
  }
  
  static onAuthStateChanged(callback: (user: User | null) => void): () => void {
    return auth.onAuthStateChanged((firebaseUser) => {
      if (firebaseUser) {
        const user: User = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: firebaseUser.displayName || undefined,
          photoURL: firebaseUser.photoURL || undefined,
        };
        callback(user);
      } else {
        callback(null);
      }
    });
  }
  
  // Récupérer le profil utilisateur avec informations CGU
  static async getUserProfile(uid: string): Promise<UserProfile | null> {
    try {
      const userDoc = await firestore.collection('users').doc(uid).get();
      if (userDoc.exists) {
        const data = userDoc.data();
        return {
          uid,
          email: data?.email || '',
          termsAccepted: data?.termsAccepted || false
        };
      }
      return null;
    } catch (error) {
      console.error('[AuthService] Error getting user profile:', error);
      return null;
    }
  }

  // Marquer les CGU comme acceptées pour un utilisateur
  static async acceptTermsForUser(uid: string): Promise<void> {
    try {
      await firestore.collection('users').doc(uid).update({
        termsAccepted: true,
        termsAcceptedAt: new Date()
      });
      console.log('[AuthService] Terms accepted for user:', uid);
    } catch (error) {
      console.error('[AuthService] Error accepting terms:', error);
      throw error;
    }
  }
  
  // Méthode pour vider complètement la session Firebase (utile pour le mode invité)
  static async clearAllAuth(): Promise<void> {
    try {
      await firebase.auth().signOut();
      // Vider aussi le cache AsyncStorage pour toutes les clés Firebase possibles
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const keys = await AsyncStorage.getAllKeys();
      const firebaseKeys = keys.filter((key: string) => key.includes('firebase:auth'));
      if (firebaseKeys.length > 0) {
        await AsyncStorage.multiRemove(firebaseKeys);
      }
      console.log('🧹 AuthService - Session complètement vidée');
    } catch (error) {
      console.error('❌ AuthService - Erreur lors du vidage de session:', error);
    }
  }
  
  // Messages d'erreur en français
  private static getErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case 'auth/user-not-found':
        return 'Aucun compte trouvé avec cet email';
      case 'auth/wrong-password':
        return 'Mot de passe incorrect';
      case 'auth/email-already-in-use':
        return 'Un compte existe déjà avec cet email';
      case 'auth/weak-password':
        return 'Le mot de passe doit contenir au moins 6 caractères';
      case 'auth/invalid-email':
        return 'Adresse email invalide';
      case 'auth/network-request-failed':
        return 'Erreur de connexion réseau';
      case 'auth/too-many-requests':
        return 'Trop de tentatives. Réessayez plus tard';
      default:
        return 'Erreur d\'authentification';
    }
  }
}
