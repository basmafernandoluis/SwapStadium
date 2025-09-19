import firebase from 'firebase/app';
import { auth, firestore } from './firebase';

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
}

export class AuthService {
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
