import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from '../../hooks/useTranslation';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { colors } from '../../theme';
import { useGlobalToast } from '../../contexts/ToastContext';
import { AuthService } from '../../services/authService';
import { TicketService } from '../../services/ticketService';
import { NotificationService } from '../../services/notificationService';

const ProfileScreen = () => {
  const { user, signOut } = useAuth();
  const { t, changeLanguage, locale } = useTranslation();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { showSuccess, showError } = useGlobalToast();

  const [phone, setPhone] = useState<string>('');
  const [whatsapp, setWhatsapp] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [miniStats, setMiniStats] = useState<{ userTickets: number; totalTickets: number; loading: boolean }>({ userTickets: 0, totalTickets: 0, loading: true });
  const [unreadCount, setUnreadCount] = useState<number>(0);

  useEffect(() => {
    (async () => {
      const merged = await AuthService.getCurrentUserMerged();
      setPhone(merged?.phone || '');
      setWhatsapp(merged?.whatsapp || '');
    })();
  }, []);

  useEffect(() => {
    const loadStats = async () => {
      try {
        setMiniStats(prev => ({ ...prev, loading: true }));
        const allTicketsResult = await TicketService.getPublicActiveTickets({ limit: 200 });
        const userTicketsResult = user ? await TicketService.getMyTickets() : { success: true, tickets: [] as any[] };
        setMiniStats({
          userTickets: (userTicketsResult as any).tickets?.length || 0,
          totalTickets: (allTicketsResult as any).tickets?.length || 0,
          loading: false,
        });
      } catch (e) {
        setMiniStats(prev => ({ ...prev, loading: false }));
      }
    };
    loadStats();
  }, [user]);

  useEffect(() => {
    const unsub = NotificationService.subscribeUnreadCount((n)=> setUnreadCount(n));
    return () => { try { unsub(); } catch {} };
  }, []);

  const handleSignOut = async () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Déconnexion', 
          onPress: async () => {
            try {
              showSuccess('🔄 Déconnexion en cours...');
              await signOut();
              showSuccess('✅ Déconnexion réussie ! À bientôt sur SwapStadium 👋');
              // Rester dans l'application en mode invité (retour aux onglets)
              try {
                navigation.reset({ index: 0, routes: [{ name: 'Main' as any }] });
              } catch {}
            } catch (error: any) {
              console.error('Erreur de déconnexion:', error);
              showError(`❌ Erreur de déconnexion: ${error.message || 'Veuillez réessayer'}`);
            }
          }, 
          style: 'destructive' 
        }
      ]
    );
  };

  const ProfileItem = ({ icon, title, subtitle, onPress, showArrow = true }: any) => (
    <TouchableOpacity style={styles.profileItem} onPress={onPress}>
      <View style={styles.profileItemLeft}>
  <Ionicons name={icon} size={24} color={colors.primary} />
        <View style={styles.profileItemTexts}>
          <Text style={styles.profileItemTitle}>{title}</Text>
          {subtitle && <Text style={styles.profileItemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {showArrow && <Ionicons name="chevron-forward" size={20} color="#ccc" />}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      {!user ? (
        /* Mode invité - Écran de connexion */
        <View style={styles.guestContainer}>
          <View style={styles.guestHeader}>
            <Ionicons name="person-outline" size={80} color={colors.border} />
            <Text style={styles.guestTitle}>Rejoignez SwapStadium</Text>
            <Text style={styles.guestSubtitle}>
              Créez votre profil pour accéder à toutes les fonctionnalités
            </Text>
          </View>
          
          <View style={styles.guestFeatures}>
            <View style={styles.featureItem}>
              <Ionicons name="ticket" size={20} color={colors.primary} />
              <Text style={styles.featureText}>Publiez vos billets</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="swap-horizontal" size={20} color={colors.primary} />
              <Text style={styles.featureText}>Échangez avec d'autres fans</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="star" size={20} color={colors.primary} />
              <Text style={styles.featureText}>Construisez votre réputation</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="notifications" size={20} color={colors.primary} />
              <Text style={styles.featureText}>Recevez des notifications</Text>
            </View>
          </View>
          
          <View style={styles.guestActions}>
            <TouchableOpacity 
              style={styles.primaryButton} 
              onPress={() => navigation.navigate('Register')}
            >
              <Ionicons name="person-add" size={20} color="white" />
              <Text style={styles.primaryButtonText}>Créer un compte</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.secondaryButton} 
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.secondaryButtonText}>J'ai déjà un compte</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.tertiaryButton} 
              onPress={() => navigation.navigate('Search')}
            >
              <Text style={styles.tertiaryButtonText}>Continuer sans compte</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Mode utilisateur connecté - Profil normal */
        <>
          {/* Header du profil */}
          <View style={styles.header}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={40} color={colors.primary} />
              </View>
              <TouchableOpacity style={styles.editAvatarButton}>
                <Ionicons name="camera" size={16} color="white" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.userName}>{user?.displayName}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
            
            {/* Indicateur de statut de connexion */}
            <View style={styles.connectionStatus}>
              <Ionicons name="wifi" size={16} color="#4CAF50" />
              <Text style={styles.connectionText}>Connecté</Text>
            </View>

            {/* Mini stats compactes */}
            <View style={styles.miniStatsRow}>
              <View style={[styles.miniStatCard, { borderLeftColor: '#FF9800' }]}>
                <View style={styles.miniStatHeader}>
                  <Ionicons name="ticket" size={18} color="#FF9800" />
                  <Text style={styles.miniStatLabel}>Mes billets</Text>
                </View>
                <Text style={styles.miniStatValue}>{miniStats.loading ? '…' : miniStats.userTickets}</Text>
              </View>
              <View style={[styles.miniStatCard, { borderLeftColor: '#9C27B0' }]}>
                <View style={styles.miniStatHeader}>
                  <Ionicons name="library" size={18} color="#9C27B0" />
                  <Text style={styles.miniStatLabel}>Billets actifs</Text>
                </View>
                <Text style={styles.miniStatValue}>{miniStats.loading ? '…' : miniStats.totalTickets}</Text>
              </View>
            </View>
        
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{typeof (user as any)?.rating === 'number' ? (user as any).rating.toFixed(1) : '0.0'}</Text>
            <Text style={styles.statLabel}>Note</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{(user as any)?.totalExchanges || 0}</Text>
            <Text style={styles.statLabel}>Échanges</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={styles.verifiedContainer}>
              <Ionicons 
                name={(user as any)?.verified ? "checkmark-circle" : "close-circle"} 
                size={20} 
                color={(user as any)?.verified ? colors.success : colors.error} 
              />
            </View>
            <Text style={styles.statLabel}>
              {(user as any)?.verified ? 'Vérifié' : 'Non vérifié'}
            </Text>
          </View>
        </View>
      </View>

      {/* Options du profil */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mon compte</Text>
        
        <ProfileItem
          icon="person-outline"
          title="Modifier le profil"
          subtitle="Nom, photo, informations"
          onPress={() => navigation.navigate('EditProfile')}
        />

        {/* Edition Téléphone / WhatsApp */}
        <View style={styles.editBlock}>
          <Text style={styles.editLabel}>Téléphone</Text>
          <TextInput
            style={styles.input}
            placeholder="Numéro de téléphone"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          <Text style={[styles.editLabel, {marginTop:10}]}>WhatsApp</Text>
          <TextInput
            style={styles.input}
            placeholder="Numéro WhatsApp"
            keyboardType="phone-pad"
            value={whatsapp}
            onChangeText={setWhatsapp}
          />
          <TouchableOpacity
            style={[styles.saveBtn, saving && {opacity:0.6}]}
            disabled={saving}
            onPress={async ()=>{
              if (!user?.uid) { showError('Utilisateur non connecté'); return; }
              try {
                setSaving(true);
                await AuthService.updateUserProfile(user.uid, { phone: phone || null as any, whatsapp: whatsapp || null as any });
                showSuccess('Profil mis à jour');
              } catch (e:any) {
                console.error('update profile error', e); showError('Erreur de mise à jour');
              } finally { setSaving(false); }
            }}
          >
            <Ionicons name="save" size={16} color="white" />
            <Text style={styles.saveBtnText}>Enregistrer</Text>
          </TouchableOpacity>
          
          
        </View>
        
        <ProfileItem
          icon="notifications-outline"
          title={`Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
          subtitle="Gérer les notifications"
          onPress={() => navigation.navigate('Notifications')}
        />
        
        <ProfileItem
          icon="language"
          title="Langue"
          subtitle={locale === 'fr' ? 'Français' : 'English'}
          onPress={() => changeLanguage(locale === 'fr' ? 'en' : 'fr')}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        
        <ProfileItem
          icon="document-text-outline"
          title="Conditions d'utilisation"
          onPress={() => navigation.navigate('Terms')}
        />
        
        <ProfileItem
          icon="help-circle-outline"
          title="Centre d'aide"
          onPress={() =>
            Alert.alert(
              "Centre d'aide",
              "Consultez la FAQ ou contactez-nous à support@swapstadium.com. Nous vous répondrons rapidement."
            )
          }
        />
        
        <ProfileItem
          icon="mail-outline"
          title="Nous contacter"
          onPress={() => Alert.alert('Contact', 'support@swapstadium.com')}
        />
      </View>

      {/* Section Déconnexion */}
      <View style={styles.section}>
        <ProfileItem
          icon="log-out-outline"
          title="Se déconnecter"
          onPress={handleSignOut}
          showArrow={false}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.appVersion}>SwapStadium v1.0.0</Text>
      </View>
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  verifiedContainer: {
    marginBottom: 2,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E9F8EF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginTop: 8,
    marginBottom: 10,
  },
  connectionText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
    marginLeft: 6,
  },
  miniStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
    marginBottom: 4,
  },
  miniStatCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderLeftWidth: 3,
  },
  miniStatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniStatLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  miniStatValue: {
    marginTop: 6,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  section: {
    backgroundColor: colors.surface,
    marginTop: 20,
  },
  editBlock: { paddingHorizontal: 20, paddingBottom: 16 },
  editLabel: { fontSize: 13, color: colors.textSecondary, marginBottom: 6, marginTop: 2 },
  input: { height: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, backgroundColor: colors.surface },
  saveBtn: { marginTop: 12, backgroundColor: colors.primary, paddingVertical: 10, borderRadius: 8, alignItems: 'center', flexDirection: 'row', justifyContent:'center', gap: 8 },
  saveBtnText: { color: 'white', fontWeight: '700' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.textPrimary,
    padding: 20,
    paddingBottom: 10,
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileItemTexts: {
    marginLeft: 15,
    flex: 1,
  },
  profileItemTitle: {
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  profileItemSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  appVersion: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  guestContainer: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 20,
  },
  guestHeader: {
    alignItems: 'center',
    marginBottom: 40,
  },
  guestTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginTop: 20,
    textAlign: 'center',
  },
  guestSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  guestFeatures: {
    marginBottom: 40,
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
  guestActions: {
    gap: 15,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 10,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.primary,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  tertiaryButton: {
    backgroundColor: 'transparent',
    padding: 12,
    alignItems: 'center',
  },
  tertiaryButtonText: {
    color: colors.textSecondary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});

export default ProfileScreen;
