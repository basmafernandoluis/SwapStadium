import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Dimensions,
  TextInput,
  Image,
  StatusBar,
  Alert
} from 'react-native';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { TicketService } from '../services/ticketService';
import { NotificationService } from '../services/notificationService';
import { ExchangeService } from '../services/exchangeService';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Utilisation du type Ticket provenant du service pour éviter les divergences
import { Ticket as ServiceTicket } from '../services/ticketService';
import { RootStackParamList } from '../navigation/AppNavigator';
import SwapStadiumLogo from '../components/SwapStadiumLogo';
import { searchStore } from '../store/searchStore';

const { width } = Dimensions.get('window');

const HomeScreen = () => {
  const [recentTickets, setRecentTickets] = useState<ServiceTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTickets, setFilteredTickets] = useState<ServiceTicket[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const lastSeenRef = React.useRef<number>(0);
  
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  // Fonction pour obtenir le drapeau selon les équipes
  const getTeamFlag = (homeTeam: string, awayTeam: string) => {
    const teams = (homeTeam + ' ' + awayTeam).toLowerCase();
    
    // Drapeaux spécifiques par équipe
    if (teams.includes('maroc') || teams.includes('morocco')) return '🇲🇦';
    if (teams.includes('egypte') || teams.includes('egypt')) return '🇪🇬';
    if (teams.includes('algérie') || teams.includes('algeria')) return '🇩🇿';
    if (teams.includes('tunisia') || teams.includes('tunisie')) return '🇹🇳';
    if (teams.includes('senegal') || teams.includes('sénégal')) return '🇸🇳';
    if (teams.includes('cameroun') || teams.includes('cameroon')) return '🇨🇲';
    if (teams.includes('nigeria')) return '🇳🇬';
    if (teams.includes('ghana')) return '🇬🇭';
    if (teams.includes('mali')) return '🇲🇱';
    if (teams.includes('burkina')) return '🇧🇫';
    if (teams.includes('côte') || teams.includes('ivoire') || teams.includes('ivory')) return '🇨🇮';
    
    // Équipes européennes
    if (teams.includes('france')) return '🇫🇷';
    if (teams.includes('espagne') || teams.includes('spain')) return '🇪🇸';
    if (teams.includes('portugal')) return '🇵🇹';
    if (teams.includes('italie') || teams.includes('italy')) return '🇮🇹';
    if (teams.includes('allemagne') || teams.includes('germany')) return '🇩🇪';
    if (teams.includes('angleterre') || teams.includes('england')) return '🏴󠁧󠁢󠁥󠁮󠁧󠁿';
    if (teams.includes('belgique') || teams.includes('belgium')) return '🇧🇪';
    if (teams.includes('pays-bas') || teams.includes('netherlands')) return '🇳🇱';
    
    // Drapeaux par défaut selon la compétition
    return '⚽'; // Icône générique
  };

  // Fonction pour obtenir la couleur et l'icône selon la compétition
  const getCompetitionStyle = (competition: string, homeTeam?: string, awayTeam?: string) => {
    const comp = competition.toLowerCase();
    
    if (comp.includes('can') || comp.includes('caf') || comp.includes('maroc') || comp.includes('morocco') || comp.includes('africa')) {
      return {
        gradient: ['#800000', '#b91c1c'],
        icon: getTeamFlag(homeTeam || '', awayTeam || ''),
        badge: 'CAN 2025',
        badgeColor: '#fbbf24'
      };
    } else if (comp.includes('champions') || comp.includes('uefa') || comp.includes('champion')) {
      return {
        gradient: ['#010159', '#1e40af'],
        icon: '⚽',
        badge: 'UCL',
        badgeColor: '#059669'
      };
    } else if (comp.includes('liga') || comp.includes('spain') || comp.includes('espagne')) {
      return {
        gradient: ['#dc2626', '#ef4444'],
        icon: '🔥',
        badge: 'LA LIGA',
        badgeColor: '#f59e0b'
      };
    } else if (comp.includes('world') || comp.includes('fifa') || comp.includes('mondial')) {
      return {
        gradient: ['#7c3aed', '#8b5cf6'],
        icon: '🌍',
        badge: 'WORLD CUP',
        badgeColor: '#06b6d4'
      };
    } else if (comp.includes('premier') || comp.includes('england') || comp.includes('anglais')) {
      return {
        gradient: ['#3b0764', '#6b21a8'],
        icon: '👑',
        badge: 'PREMIER',
        badgeColor: '#84cc16'
      };
    } else if (comp.includes('serie') || comp.includes('italy') || comp.includes('italien')) {
      return {
        gradient: ['#065f46', '#047857'],
        icon: '🇮🇹',
        badge: 'SERIE A',
        badgeColor: '#ef4444'
      };
    } else {
      return {
        gradient: ['#374151', '#4b5563'],
        icon: '⚽',
        badge: 'MATCH',
        badgeColor: '#6b7280'
      };
    }
  };
  const { user, signOut } = useAuth();
  const { t } = useTranslation();

  const loadRecentTickets = async () => {
    try {
      // Utilise désormais le feed public (hors billets de l'utilisateur)
      const result = await TicketService.getPublicActiveTickets({ limit: 20 });
      if (result.success && result.tickets) {
        // Filtrer uniquement les tickets d'échange et avec un id défini
        const tickets = result.tickets
          .filter(t => !!t.id && (t as any).category !== 'giveaway')
          .slice(0, 8) as ServiceTicket[];
        setRecentTickets(tickets);
        setFilteredTickets(tickets);
      } else {
        setRecentTickets([]);
        setFilteredTickets([]);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des billets récents:', error);
      setRecentTickets([]);
      setFilteredTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setFilteredTickets(recentTickets);
    } else {
      const filtered = recentTickets.filter(ticket => 
        ticket.match.homeTeam.toLowerCase().includes(query.toLowerCase()) ||
        ticket.match.awayTeam.toLowerCase().includes(query.toLowerCase()) ||
        ticket.match.stadium.toLowerCase().includes(query.toLowerCase()) ||
        ticket.match.competition.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredTickets(filtered);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecentTickets();
    setRefreshing(false);
  };

  const handleEventClick = (eventType: string, competitionName: string) => {
    // Utiliser le store pour passer les paramètres
    console.log('🚀 HOMESCREEN - Clic sur événement:', eventType, 'avec compétition:', competitionName);
    searchStore.setEventFilter(eventType, competitionName);
    navigation.navigate('Search' as never);
    console.log('🚀 HOMESCREEN - Navigation lancée avec store');
  };

  useEffect(() => {
    loadRecentTickets();
  }, []);

  useEffect(() => {
    handleSearch(searchQuery);
  }, [recentTickets]);

  useEffect(() => {
    // Subscribe to unread notifications for header badge
    const unsub = NotificationService.subscribeUnreadCount((count) => setUnreadCount(count));
    // Fallback: also compute from exchange streams in case Firestore notifications are unavailable
    let unsubIn: Function | null = null;
    let unsubOut: Function | null = null;
    (async () => {
      const u = (user as any)?.uid || (user as any)?.id;
      if (!u) return;
      try {
        const raw = await AsyncStorage.getItem(`notif:lastSeen:${u}`);
        lastSeenRef.current = raw ? parseInt(raw, 10) : 0;
      } catch {}
      const recompute = (incoming: any[] | null, outgoing: any[] | null) => {
        const inc = (incoming || []) as any[];
        const out = (outgoing || []) as any[];
        let derived = 0;
        const lastSeen = lastSeenRef.current || 0;
        inc.forEach((r: any) => {
          const st = (r.status || 'pending').toLowerCase();
          if (st === 'pending' && (new Date(r.createdAt).getTime() > lastSeen)) derived++;
          if (st === 'cancelled' && (new Date(r.updatedAt).getTime() > lastSeen)) derived++;
          if (st === 'accepted' && (new Date(r.updatedAt).getTime() > lastSeen)) derived++;
        });
        out.forEach((r: any) => {
          const st = (r.status || 'pending').toLowerCase();
          if (st === 'rejected' && (new Date(r.updatedAt).getTime() > lastSeen)) derived++;
          if (st === 'accepted' && (new Date(r.updatedAt).getTime() > lastSeen)) derived++;
        });
        // Prefer stored count when > 0, else use derived
        setUnreadCount(prev => prev > 0 ? prev : derived);
      };
      try { unsubIn = ExchangeService.subscribeIncoming((reqs)=> recompute(reqs, null)); } catch {}
      try { unsubOut = ExchangeService.subscribeOutgoing((reqs)=> recompute(null, reqs)); } catch {}
    })();
    return () => { try { unsub(); } catch {} try { unsubIn && (unsubIn as any)(); } catch {} try { unsubOut && (unsubOut as any)(); } catch {} };
  }, []);

  const QuickActionCard = ({ icon, title, subtitle, onPress, color }: any) => (
    <TouchableOpacity style={[styles.actionCard, { borderLeftColor: color }]} onPress={onPress}>
      <View style={styles.actionHeader}>
        <Ionicons name={icon} size={24} color={color} />
        <Text style={styles.actionTitle}>{title}</Text>
      </View>
      <Text style={styles.actionSubtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );

  const TicketCard = ({ ticket }: { ticket: ServiceTicket }) => {
    const compStyle = getCompetitionStyle(ticket.match.competition, ticket.match.homeTeam, ticket.match.awayTeam);
    
    return (
      <TouchableOpacity 
        style={[styles.ticketCard, { 
          backgroundColor: compStyle.gradient[0],
          borderLeftColor: compStyle.gradient[1],
          borderLeftWidth: 5
        }]}
        onPress={() => navigation.navigate('TicketDetails' as any, { ticketId: ticket.id })}
        activeOpacity={0.8}
      >
        {/* Badge de compétition repositionné */}
        <View style={{ 
          alignSelf: 'flex-end',
          backgroundColor: compStyle.badgeColor, 
          paddingHorizontal: 8, 
          paddingVertical: 4, 
          borderRadius: 12,
          marginBottom: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.2,
          shadowRadius: 2,
          elevation: 3
        }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 10, 
            fontWeight: 'bold',
            letterSpacing: 0.3
          }}>{compStyle.badge}</Text>
        </View>

        {/* Header avec équipes sur même ligne - HomeScreen largeur complète */}
        <View style={{ 
          marginBottom: 16, 
          marginTop: 0, // Réduit car le badge est au-dessus
          marginHorizontal: 12, // Beaucoup plus d'espace pour les équipes
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {/* Conteneur horizontal pour les équipes */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            paddingHorizontal: 4
          }}>
            {/* Équipe domicile avec icône */}
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              paddingHorizontal: 6,
              paddingVertical: 8,
              borderRadius: 8,
              marginRight: 4,
              minHeight: 55, // Augmenté pour 2 lignes
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <Text style={{ 
                color: 'white', 
                fontSize: 11, // Taille fixe lisible
                fontWeight: 'bold', 
                textAlign: 'center', 
                textShadowColor: 'rgba(0, 0, 0, 0.4)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 2,
                lineHeight: 14 // Espacement entre les lignes
              }} numberOfLines={2}>
                {compStyle.icon} {ticket.match.homeTeam}
              </Text>
            </View>
            
            {/* Séparateur VS compact */}
            <View style={{
              backgroundColor: 'rgba(255, 255, 255, 0.25)',
              paddingHorizontal: 8, // Augmenté
              paddingVertical: 6, // Augmenté
              borderRadius: 8,
              marginHorizontal: 3
            }}>
              <Text style={{ 
                fontSize: 12, // Augmenté
                fontWeight: 'bold', 
                color: 'white',
                letterSpacing: 1
              }}>VS</Text>
            </View>
            
            {/* Équipe extérieure */}
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              paddingHorizontal: 6,
              paddingVertical: 8,
              borderRadius: 8,
              marginLeft: 4,
              minHeight: 55, // Augmenté pour 2 lignes
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <Text style={{ 
                color: 'white', 
                fontSize: 11, // Taille fixe lisible
                fontWeight: 'bold', 
                textAlign: 'center', 
                textShadowColor: 'rgba(0, 0, 0, 0.4)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 2,
                lineHeight: 14 // Espacement entre les lignes
              }} numberOfLines={2}>
                {ticket.match.awayTeam}
              </Text>
            </View>
          </View>
        </View>

        {/* Informations du match - style compact */}
        <View style={{ marginBottom: 12, marginTop: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Ionicons name="location" size={12} color="rgba(255,255,255,0.8)" />
            <Text style={{ 
              color: 'rgba(255,255,255,0.9)', 
              marginLeft: 4, 
              flex: 1,
              fontSize: 12,
              fontWeight: '500'
            }} numberOfLines={1}>{ticket.match.stadium}</Text>
          </View>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Ionicons name="calendar" size={12} color="rgba(255,255,255,0.8)" />
            <Text style={{ 
              color: 'rgba(255,255,255,0.9)', 
              marginLeft: 4,
              fontSize: 12,
              fontWeight: '500'
            }}>
              {new Date(ticket.match.date).toLocaleDateString('fr-FR')}
            </Text>
          </View>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Ionicons name="ticket" size={12} color="rgba(255,255,255,0.8)" />
              <Text style={{ 
                color: 'rgba(255,255,255,0.8)', 
                marginLeft: 4,
                fontSize: 11,
                fontWeight: '500'
              }}>Section {ticket.currentSeat.section} - Rangée {ticket.currentSeat.row}</Text>
            </View>
            
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="star" size={12} color="#FFD700" />
              <Text style={{ 
                color: 'rgba(255,255,255,0.9)', 
                marginLeft: 2,
                fontSize: 11,
                fontWeight: '500'
              }}>{typeof ticket.userRating === 'number' ? ticket.userRating.toFixed(1) : '5.0'}</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      
      {/* Header avec logo et bouton profil */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoContainer}>
            <SwapStadiumLogo size={32} color={colors.primary} />
            <Text style={styles.logoText}>SwapStadium</Text>
          </View>
        </View>
        
        <View style={styles.headerRight}>
          {user && (
            <>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications' as never)}
                style={[styles.iconButton, { position: 'relative' }]}
              >
                <Ionicons name="notifications-outline" size={24} color={colors.iconDefault} />
                {unreadCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
              
              {/* Bouton de déconnexion */}
              <TouchableOpacity
                onPress={() => {
                  Alert.alert(
                    'Déconnexion',
                    'Voulez-vous vous déconnecter ?',
                    [
                      { text: 'Annuler', style: 'cancel' },
                      { 
                        text: 'Se déconnecter', 
                        onPress: async () => {
                          try {
                            await signOut();
                            // Rester sur les onglets en mode invité
                            try {
                              navigation.reset({ index: 0, routes: [{ name: 'Main' as any }] });
                            } catch {}
                          } catch (error) {
                            console.error('Erreur déconnexion:', error);
                          }
                        }
                      }
                    ]
                  );
                }}
                style={styles.iconButton}
              >
                <Ionicons name="log-out-outline" size={24} color={colors.iconDefault} />
              </TouchableOpacity>
            </>
          )}
          
          <TouchableOpacity
            onPress={() => user ? navigation.navigate('Profile' as never) : navigation.navigate('Login' as never)}
            style={styles.profileButton}
          >
            {user ? (
              <View style={styles.userAvatar}>
                <Text style={styles.userInitial}>
                  {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                </Text>
              </View>
            ) : (
              <Ionicons name="person-outline" size={24} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Message de bienvenue personnalisé */}
        <View style={styles.welcomeSection}>
          {user ? (
            <>
              <Text style={styles.welcomeText}>Bonjour {user.displayName || 'Utilisateur'} !</Text>
              <Text style={styles.welcomeSubtext}>Trouvez le billet parfait ou échangez le vôtre</Text>
            </>
          ) : (
            <>
              <Text style={styles.welcomeText}>Bienvenue sur SwapStadium</Text>
              <Text style={styles.welcomeSubtext}>Découvrez les billets disponibles</Text>
              <TouchableOpacity 
                style={styles.loginPrompt}
                onPress={() => navigation.navigate('Login' as never)}
              >
                <Text style={styles.loginPromptText}>Connectez-vous pour accéder à toutes les fonctionnalités</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Section Événements à la une */}
        <View style={styles.featuredEventsSection}>
          <Text style={styles.sectionTitle}>🔥 Événements à la une</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredEventsContainer}
          >
            <TouchableOpacity 
              style={[styles.featuredEventCard, { backgroundColor: '#800000' }]}
              onPress={() => handleEventClick('CAN_MAROC_2025', 'can 2025')}
            >
              <View style={styles.eventBadge}>
                <Text style={styles.eventBadgeText}>NOUVEAU</Text>
              </View>
              <Text style={styles.eventTitle}>CAN MAROC 2025</Text>
              <Text style={styles.eventSubtitle}>Coupe d'Afrique des Nations</Text>
              <Text style={styles.eventDate}>Déc 2025 - Jan 2026 •</Text>
              <View style={styles.eventStats}>
                <Text style={styles.eventStatsText}>🎫 120+ billets disponibles</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.featuredEventCard, { backgroundColor: '#010159' }]}
              onPress={() => handleEventClick('CHAMPIONS_LEAGUE', 'ligue des champions')}
            >
              <View style={[styles.eventBadge, { backgroundColor: '#fbbf24' }]}>
                <Text style={[styles.eventBadgeText, { color: '#000' }]}>HOT</Text>
              </View>
              <Text style={styles.eventTitle}>LIGUE DES CHAMPIONS</Text>
              <Text style={styles.eventSubtitle}>Phase finale</Text>
              <Text style={styles.eventDate}>Mars 2025 • Europe</Text>
              <View style={styles.eventStats}>
                <Text style={styles.eventStatsText}>⚡ 85+ échanges actifs</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.featuredEventCard, { backgroundColor: '#dc2626' }]}
              onPress={() => handleEventClick('CLASSICO', 'la liga')}
            >
              <View style={[styles.eventBadge, { backgroundColor: '#fcd34d' }]}>
                <Text style={[styles.eventBadgeText, { color: '#000' }]}>TRENDING</Text>
              </View>
              <Text style={styles.eventTitle}>CLASSICO</Text>
              <Text style={styles.eventSubtitle}>Real vs Barcelona</Text>
              <Text style={styles.eventDate}>Avril 2025 • Santiago Bernabéu</Text>
              <View style={styles.eventStats}>
                <Text style={styles.eventStatsText}>🔥 200+ demandes</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.featuredEventCard, { backgroundColor: '#7c3aed' }]}
              onPress={() => handleEventClick('WORLD_CUP_2026', 'world cup 2026')}
            >
              <View style={styles.eventBadge}>
                <Text style={styles.eventBadgeText}>BIENTÔT</Text>
              </View>
              <Text style={styles.eventTitle}>WORLD CUP 2026</Text>
              <Text style={styles.eventSubtitle}>Qualifications</Text>
              <Text style={styles.eventDate}>2025-2026 • Global</Text>
              <View style={styles.eventStats}>
                <Text style={styles.eventStatsText}>🌍 Préparez-vous!</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Section de recherche rapide */}
        <View style={styles.searchSection}>
          <Text style={styles.sectionTitle}>Recherche rapide</Text>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color={colors.iconDefault} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher par équipe, stade ou compétition..."
              value={searchQuery}
              onChangeText={handleSearch}
              placeholderTextColor="#999"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity 
                onPress={() => handleSearch('')}
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={20} color={colors.iconDefault} />
              </TouchableOpacity>
            )}
          </View>
          
          {/* Boutons de recherche rapide */}
          <View style={styles.quickFilters}>
            <TouchableOpacity 
              style={styles.quickFilter}
              onPress={() => handleSearch('PSG')}
            >
              <Text style={styles.quickFilterText}>PSG</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickFilter}
              onPress={() => handleSearch('OM')}
            >
              <Text style={styles.quickFilterText}>OM</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickFilter}
              onPress={() => handleSearch('Lyon')}
            >
              <Text style={styles.quickFilterText}>OL</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickFilter}
              onPress={() => navigation.navigate('Search' as never)}
            >
              <Text style={styles.quickFilterText}>Recherche avancée</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section Conseil du jour */}
        <View style={styles.tipSection}>
          <View style={styles.tipCard}>
            <View style={styles.tipHeader}>
              <Text style={styles.tipTitle}>💡 Conseil du jour</Text>
              <View style={styles.tipBadge}>
                <Text style={styles.tipBadgeText}>NOUVEAU</Text>
              </View>
            </View>
            <Text style={styles.tipText}>
              Les billets pour la CAN MAROC 2025 sont très recherchés ! 
              Échangez dès maintenant pour obtenir les meilleures places. 
              Les matchs d'ouverture à Rabat se remplissent rapidement.
            </Text>
            <TouchableOpacity 
              style={styles.tipButton}
              onPress={() => navigation.navigate('Search' as never)}
            >
              <Text style={styles.tipButtonText}>Voir les opportunités</Text>
              <Ionicons name="arrow-forward" size={16} color="#1e3a8a" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Actions rapides (seulement pour les utilisateurs connectés) */}
        {user && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Actions rapides</Text>
            <View style={styles.actionsContainer}>
              <QuickActionCard
                icon="add-circle"
                title={t('tickets.addTicket')}
                subtitle="Publiez votre billet"
                color={colors.success}
                onPress={() => navigation.navigate('AddTicket' as never)}
              />
              <QuickActionCard
                icon="swap-horizontal"
                title={t('exchange.myExchanges')}
                subtitle="Gérez vos échanges"
                color={colors.accent}
                onPress={() => navigation.navigate('Exchanges' as never)}
              />
            </View>
          </View>
        )}

        {/* Billets disponibles */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {searchQuery ? `Résultats pour "${searchQuery}"` : 'Billets disponibles'}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Search' as never)}>
              <Text style={styles.seeAllText}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>{t('common.loading')}</Text>
            </View>
          ) : filteredTickets.length > 0 ? (
            <View style={styles.ticketsContainer}>
              {filteredTickets.map((ticket) => (
                <TicketCard key={ticket.id} ticket={ticket} />
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="ticket-outline" size={48} color={colors.border} />
              <Text style={styles.emptyText}>
                {searchQuery ? 'Aucun billet trouvé pour cette recherche' : 'Aucun billet disponible'}
              </Text>
              {searchQuery && (
                <TouchableOpacity 
                  style={styles.clearSearchButton}
                  onPress={() => handleSearch('')}
                >
                  <Text style={styles.clearSearchText}>Effacer la recherche</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Conseils de sécurité */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Conseils de sécurité</Text>
          <View style={styles.warningContainer}>
            <View style={styles.warningCard}>
              <Ionicons name="shield-checkmark" size={20} color={colors.success} />
              <Text style={styles.warningText}>
                {t('warnings.meetInPublic')}
              </Text>
            </View>
            <View style={styles.warningCard}>
              <Ionicons name="eye" size={20} color={colors.primary} />
              <Text style={styles.warningText}>
                {t('warnings.verifyTickets')}
              </Text>
            </View>
            <View style={styles.warningCard}>
              <Ionicons name="ban" size={20} color={colors.error} />
              <Text style={styles.warningText}>
                {t('warnings.noFinancialTransaction')}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingTop: 50, // For status bar
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    marginLeft: 8,
  },
  iconButton: {
    padding: 8,
    borderRadius: 20,
  },
  badge: {
    position: 'absolute',
    right: 2,
    top: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.badge,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  profileButton: {
    padding: 8,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInitial: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  scrollContent: {
    flex: 1,
  },
  welcomeSection: {
    padding: 20,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 5,
  },
  welcomeSubtext: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 15,
  },
  loginPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F4FF',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  loginPromptText: {
    flex: 1,
    color: colors.primary,
    fontSize: 14,
    marginRight: 8,
  },
  guestModeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f8ff',
    padding: 8,
    borderRadius: 6,
    marginTop: 10,
  },
  guestModeText: {
    flex: 1,
    color: colors.primary,
    fontSize: 12,
    marginLeft: 6,
    fontStyle: 'italic',
  },
  searchSection: {
    padding: 20,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 12,
    marginBottom: 15,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
  },
  clearButton: {
    padding: 5,
  },
  quickFilters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickFilter: {
    backgroundColor: '#E8F4FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  quickFilterText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '500',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.textPrimary,
  },
  notificationButton: {
    padding: 8,
  },
  section: {
    marginBottom: 10,
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  seeAllText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '500',
  },
  actionsContainer: {
    gap: 10,
  },
  actionCard: {
    backgroundColor: colors.surface,
    padding: 20,
    borderRadius: 10,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
    color: colors.textPrimary,
  },
  actionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  ticketsContainer: {
    gap: 10,
  },
  ticketCard: {
    backgroundColor: colors.surface,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  matchTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.textPrimary,
    flex: 1,
  },
  // Catégories masquées pour le moment
  stadiumText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  dateText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  seatInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seatText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  userRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 2,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    marginTop: 10,
    color: colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
  clearSearchButton: {
    marginTop: 10,
    padding: 8,
  },
  clearSearchText: {
    color: colors.primary,
    fontSize: 14,
    textAlign: 'center',
  },
  warningContainer: {
    gap: 10,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  warningText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: colors.textSecondary,
  },
  // Styles pour la section événements à la une
  featuredEventsSection: {
    marginBottom: 20,
  },
  featuredEventsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 5,
  },
  featuredEventCard: {
    width: 280,
    marginRight: 15,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    position: 'relative',
  },
  eventBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#ef4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  eventBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  eventTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
    marginTop: 8,
  },
  eventSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 14,
    marginBottom: 8,
  },
  eventDate: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    marginBottom: 12,
  },
  eventStats: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  eventStatsText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  // Styles pour la section conseil
  tipSection: {
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  tipCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  tipBadge: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  tipBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  tipText: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 16,
  },
  tipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  tipButtonText: {
    color: '#1e3a8a',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 6,
  },
});

export default HomeScreen;
