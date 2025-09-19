import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { AuthService, User } from '../services/authService';

interface AuthContextType {
  user: User | null;
  firebaseUser: any | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (email: string, password: string, displayName: string) => Promise<User>;
  signOut: () => Promise<void>;
  clearAllAuth: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('🔍 useAuth - Démarrage du listener onAuthStateChanged');
    const unsubscribe = AuthService.onAuthStateChanged(async (firebaseUser) => {
      console.log('🔍 useAuth - onAuthStateChanged appelé:', firebaseUser ? 'Utilisateur trouvé' : 'Pas d\'utilisateur');
      setFirebaseUser(firebaseUser);
      
      if (firebaseUser) {
        try {
          console.log('🔍 useAuth - Récupération des données utilisateur...');
          const userData = await AuthService.getCurrentUser();
          setUser(userData);
          console.log('🔍 useAuth - Données utilisateur récupérées:', userData?.email);
        } catch (error) {
          console.error('Erreur lors de la récupération des données utilisateur:', error);
          setUser(null);
        }
      } else {
        console.log('🔍 useAuth - Aucun utilisateur, mode invité activé');
        setUser(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true);
      const res = await AuthService.signIn(email, password);
      if (!res.success || !res.user) {
        throw new Error(res.error || 'Erreur de connexion');
      }
      setUser(res.user);
      return res.user;
    } catch (error) {
      console.error('Erreur de connexion:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      setLoading(true);
      console.log('🔥 Hook useAuth - Début de l\'inscription:', { email, displayName });
      
      const res = await AuthService.signUp(email, password, displayName);
      console.log('✅ Hook useAuth - Inscription réussie:', res);
      if (!res.success || !res.user) {
        throw new Error(res.error || 'Erreur lors de l\'inscription');
      }
      setUser(res.user);
      
      // Log pour confirmer la mise à jour de l'état
      console.log('👤 Hook useAuth - Utilisateur connecté automatiquement après inscription');
      
      return res.user;
    } catch (error) {
      console.error('❌ Hook useAuth - Erreur d\'inscription:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await AuthService.signOut();
      setUser(null);
      setFirebaseUser(null);
    } catch (error) {
      console.error('Erreur de déconnexion:', error);
      throw error;
    }
  };

  const clearAllAuth = async () => {
    try {
      await AuthService.clearAllAuth();
      setUser(null);
      setFirebaseUser(null);
    } catch (error) {
      console.error('Erreur de vidage complet:', error);
      throw error;
    }
  };

  const updateProfile = async (updates: Partial<User>) => {
    if (!user) throw new Error('Utilisateur non connecté');
    
    try {
      await AuthService.updateUserProfile(user.uid, updates);
      setUser({ ...user, ...updates });
    } catch (error) {
      console.error('Erreur de mise à jour du profil:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    firebaseUser,
    loading,
    signIn,
    signUp,
    signOut,
    clearAllAuth,
    updateProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
};
