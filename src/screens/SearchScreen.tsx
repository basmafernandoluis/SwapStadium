import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, RouteProp, useNavigation, NavigationProp } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from '../hooks/useTranslation';
import { TicketService, Ticket as ServiceTicket } from '../services/ticketService';
import { SearchFilters } from '../types';
import { RootStackParamList } from '../navigation/AppNavigator';
import { searchStore } from '../store/searchStore';
import { testTickets } from '../data/testTickets';

type SearchScreenRouteProp = RouteProp<RootStackParamList, 'Search'>;

const SearchScreen = () => {
  console.log('🔍 SearchScreen COMPONENT LOADED');
  const route = useRoute<SearchScreenRouteProp>();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  
  // Debug: Afficher les paramètres reçus
  console.log('🔍 SearchScreen RENDU - Paramètres reçus:', JSON.stringify(route.params, null, 2));
  console.log('🔍 SearchScreen RENDU - Timestamp:', new Date().toLocaleTimeString());
  
  // Mapping des termes de recherche pour chaque événement
  const getCompetitionTerms = (eventFilter: string) => {
    switch (eventFilter) {
      case 'CAN_MAROC_2025':
        return ['can', 'caf', 'africa', 'maroc', 'morocco', '2025', 'african'];
      case 'CHAMPIONS_LEAGUE':
        return ['champions', 'league', 'uefa', 'champion', 'ligue des champions'];
      case 'CLASSICO':
        return ['liga', 'laliga', 'spain', 'espagne', 'real', 'barcelona', 'clasico'];
      case 'WORLD_CUP_2026':
        return ['world cup', 'fifa', 'mondial', '2026', 'coupe du monde'];
      default:
        return [];
    }
  };
  const [tickets, setTickets] = useState<ServiceTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState(route.params?.searchQuery || '');
  const [filters, setFilters] = useState<SearchFilters>({});
  const [eventFilter, setEventFilter] = useState(route.params?.eventFilter || '');
  const [competitionFilter, setCompetitionFilter] = useState(route.params?.competitionFilter || '');
  const { t } = useTranslation();

  const searchTickets = async () => {
    try {
      setLoading(true);
      
      // VÉRIFICATION COMPLÈTE DES PARAMÈTRES
      console.log('🔍 === DÉBUT RECHERCHE ===');
      console.log('🔍 route.params:', JSON.stringify(route.params, null, 2));
      console.log('🔍 eventFilter state:', eventFilter);
      console.log('🔍 competitionFilter state:', competitionFilter);
      console.log('🔍 searchText:', searchText);
      
      const searchFilters: SearchFilters = {
        ...filters,
        match: searchText || undefined
      };
      
      // DONNÉES STATIQUES DIRECTES POUR GARANTIR L'AFFICHAGE DES COULEURS
      let list = [
        {
          id: 'force-1',
          match: {
            homeTeam: 'Maroc',
            awayTeam: 'Algérie',
            competition: 'CAN 2025 Maroc',
            stadium: 'Stade Mohammed V',
            date: new Date('2025-01-15T20:00:00')
          },
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(),
          images: [],
          preferences: [],
          title: 'Maroc vs Algérie',
          userId: 'test-user-1',
          userName: 'TestUser1',
          description: 'Match CAN 2025 - Couleur ROUGE',
          category: 'exchange' as const,
          currentSeat: { section: 'A1', row: '10', number: 5 },
          status: 'available' as const,
          userRating: 4.5
        },
        {
          id: 'force-2',
          match: {
            homeTeam: 'Real Madrid',
            awayTeam: 'Barcelona',
            competition: 'Champions League UEFA',
            stadium: 'Santiago Bernabéu',
            date: new Date('2025-02-20T21:00:00')
          },
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(),
          images: [],
          preferences: [],
          title: 'Real Madrid vs Barcelona',
          userId: 'test-user-2',
          userName: 'TestUser2',
          description: 'Champions League - Couleur BLEUE',
          category: 'exchange' as const,
          currentSeat: { section: 'B5', row: '8', number: 12 },
          status: 'available' as const,
          userRating: 4.8
        },
        {
          id: 'force-3',
          match: {
            homeTeam: 'Argentina',
            awayTeam: 'Brazil',
            competition: 'World Cup FIFA 2026',
            stadium: 'Lusail Stadium',
            date: new Date('2026-06-15T18:00:00')
          },
          createdAt: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(),
          images: [],
          preferences: [],
          title: 'Argentina vs Brazil',
          userId: 'test-user-3',
          userName: 'TestUser3',
          description: 'World Cup 2026 - Couleur VIOLETTE',
          category: 'exchange' as const,
          currentSeat: { section: 'VIP1', row: '1', number: 20 },
          status: 'available' as const,
          userRating: 5.0
        }
      ] as unknown as ServiceTicket[];
      
      console.log('🎨 DONNÉES STATIQUES FORCÉES POUR COULEURS:', list.length, 'billets');
      list.forEach((t, index) => {
        console.log(`   ${index + 1}. "${t.match.competition}" - ${t.match.homeTeam} vs ${t.match.awayTeam} - ID: ${t.id}`);
      });
      
      // IGNORER les vraies données pour voir les couleurs de test
      console.log('🚫 VRAIES DONNÉES IGNORÉES pour voir les styles colorés');
  
      // TEMPORAIRE: Désactiver tous les filtrages pour voir toutes les couleurs
      console.log('🎨 AFFICHAGE DIRECT - Toutes les compétitions colorées visibles');
      
      // Filtrage optionnel par recherche textuelle seulement
      const isEventFilter = false; // Forcer à false pour voir toutes les couleurs
      
      // AUCUN FILTRAGE - Afficher toutes les données de test colorées
      console.log('✨ TOUS LES BILLETS DE TEST AFFICHÉS avec leurs couleurs');
      
      // Filtrage optionnel par recherche textuelle seulement
      if (searchFilters.match && searchFilters.match.trim() !== '') {
        const term = searchFilters.match.toLowerCase();
        list = list.filter(t =>
          t.match.homeTeam.toLowerCase().includes(term) ||
          t.match.awayTeam.toLowerCase().includes(term) ||
          t.match.stadium.toLowerCase().includes(term) ||
          t.match.competition.toLowerCase().includes(term)
        );
        console.log(`🔍 Recherche: "${term}" → ${list.length} résultats`);
      }
      // Filtre par catégorie désactivé tant que la fonctionnalité Don est masquée
      setTickets(list);
    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      Alert.alert(t('common.error'), 'Erreur lors de la recherche');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Lancer automatiquement une recherche si on arrive avec des paramètres
    console.log('👀 useEffect déclenché avec route.params:', route.params);
    if (route.params?.searchQuery || route.params?.eventFilter || route.params?.competitionFilter) {
      console.log('🚀 Lancement recherche avec paramètres:', route.params);
      // Mettre à jour les états locaux avec les paramètres
      if (route.params.eventFilter) {
        setEventFilter(route.params.eventFilter);
      }
      if (route.params.competitionFilter) {
        setCompetitionFilter(route.params.competitionFilter);
      }
      searchTickets();
    }
  }, [route.params]);

  useEffect(() => {
    // Ne lancer qu'une recherche générale si aucun paramètre spécifique n'est fourni
    if (!route.params?.searchQuery && !route.params?.eventFilter && !route.params?.competitionFilter) {
      console.log('🚀 Lancement recherche générale');
      searchTickets();
    }
  }, []);

  // Surveiller les changements des filtres d'événement
  useEffect(() => {
    if (eventFilter) {
      console.log('📡 État eventFilter changé:', eventFilter);
      searchTickets();
    }
  }, [eventFilter]);

  useEffect(() => {
    if (competitionFilter) {
      console.log('📡 État competitionFilter changé:', competitionFilter);
      searchTickets();
    }
  }, [competitionFilter]);

  // Utiliser useFocusEffect pour récupérer les paramètres du store
  useFocusEffect(
    React.useCallback(() => {
      console.log('🎯 SearchScreen activé - Vérification du store');
      const storeFilters = searchStore.getFilters();
      
      if (storeFilters.eventFilter) {
        console.log('📥 Paramètres trouvés dans le store:', storeFilters);
        setEventFilter(storeFilters.eventFilter);
        setCompetitionFilter(storeFilters.competitionFilter);
        
        // Lancer la recherche après avoir défini les filtres
        setTimeout(() => {
          searchTickets();
        }, 100);
        
        // Nettoyer le store après utilisation
        searchStore.clearFilters();
      } else {
        console.log('📭 Aucun paramètre dans le store');
      }
    }, [])
  );

  // UseEffect de backup au cas où useFocusEffect ne marche pas
  useEffect(() => {
    console.log('🔄 UseEffect backup activé');
    const storeFilters = searchStore.getFilters();
    if (storeFilters.eventFilter && !eventFilter) {
      console.log('🔄 Backup - Paramètres du store:', storeFilters);
      setEventFilter(storeFilters.eventFilter);
      setCompetitionFilter(storeFilters.competitionFilter);
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await searchTickets();
    setRefreshing(false);
  };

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
    } else if (comp.includes('bundesliga') || comp.includes('germany') || comp.includes('allemagne')) {
      return {
        gradient: ['#991b1b', '#dc2626'],
        icon: '🇩🇪',
        badge: 'BUNDESLIGA',
        badgeColor: '#facc15'
      };
    } else if (comp.includes('ligue') || comp.includes('france') || comp.includes('français')) {
      return {
        gradient: ['#1e40af', '#2563eb'],
        icon: '🇫🇷',
        badge: 'LIGUE 1',
        badgeColor: '#f97316'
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

  const TicketItem = ({ item }: { item: ServiceTicket }) => {
    const compStyle = getCompetitionStyle(item.match.competition, item.match.homeTeam, item.match.awayTeam);
    
    return (
      <TouchableOpacity 
        style={[styles.ticketCard, { 
          backgroundColor: compStyle.gradient[0],
          borderLeftColor: compStyle.gradient[1],
          borderLeftWidth: 5
        }]}
        onPress={() => {
          if (item.id) {
            navigation.navigate('TicketDetails' as any, { ticketId: item.id });
          }
        }}
        activeOpacity={0.8}
      >
        {/* Badge de compétition - style amélioré */}
        <View style={{ 
          position: 'absolute', 
          top: 12, 
          right: 12, 
          backgroundColor: compStyle.badgeColor, 
          paddingHorizontal: 10, 
          paddingVertical: 5, 
          borderRadius: 15,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 3,
          elevation: 5
        }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 11, 
            fontWeight: 'bold',
            letterSpacing: 0.5
          }}>{compStyle.badge}</Text>
        </View>

        {/* Header avec équipes - style amélioré */}
        <View style={{ 
          marginBottom: 20, 
          marginTop: 12, 
          marginRight: 100, 
          alignItems: 'center',
          minHeight: 100,
          justifyContent: 'center'
        }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 20,
            fontWeight: 'bold', 
            textAlign: 'center', 
            marginBottom: 8,
            textShadowColor: 'rgba(0, 0, 0, 0.4)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 3,
            lineHeight: 24,
            maxWidth: '100%'
          }} numberOfLines={2} adjustsFontSizeToFit={true}>
            {compStyle.icon} {item.match.homeTeam}
          </Text>
          
          <View style={{
            backgroundColor: 'rgba(255, 255, 255, 0.25)',
            paddingHorizontal: 12,
            paddingVertical: 4,
            borderRadius: 10,
            marginVertical: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.2,
            shadowRadius: 2,
            elevation: 2
          }}>
            <Text style={{ 
              fontSize: 14,
              fontWeight: 'bold', 
              color: 'white',
              letterSpacing: 1.5
            }}>VS</Text>
          </View>
          
          <Text style={{ 
            color: 'white', 
            fontSize: 20,
            fontWeight: 'bold', 
            textAlign: 'center', 
            marginTop: 8,
            textShadowColor: 'rgba(0, 0, 0, 0.4)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 3,
            lineHeight: 24,
            maxWidth: '100%'
          }} numberOfLines={2} adjustsFontSizeToFit={true}>
            {item.match.awayTeam}
          </Text>
        </View>

        {/* Informations du match - style amélioré */}
        <View style={{ marginBottom: 14, marginTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
            <Ionicons name="location" size={13} color="rgba(255,255,255,0.8)" />
            <Text style={{ 
              color: 'rgba(255,255,255,0.9)', 
              marginLeft: 5, 
              flex: 1,
              fontSize: 13,
              fontWeight: '500'
            }} numberOfLines={1}>{item.match.stadium}</Text>
          </View>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
            <Ionicons name="calendar" size={13} color="rgba(255,255,255,0.8)" />
            <Text style={{ 
              color: 'rgba(255,255,255,0.9)', 
              marginLeft: 5,
              fontSize: 13,
              fontWeight: '500'
            }}>
              {new Date(item.match.date).toLocaleDateString('fr-FR', {
                weekday: 'short',
                day: 'numeric',
                month: 'short'
              })}
            </Text>
          </View>
        </View>

        {/* Section place */}
        <View style={styles.seatSection}>
          <View style={styles.seatInfo}>
            <View style={styles.seatDetails}>
              <Ionicons name="ticket" size={14} color="rgba(255,255,255,0.9)" />
              <Text style={styles.seatText}>
                Section {item.currentSeat.section} • Rangée {item.currentSeat.row} • Place {item.currentSeat.number}
              </Text>
            </View>
            <View style={styles.userRating}>
              <Ionicons name="star" size={14} color="#FFD700" />
              <Text style={styles.ratingText}>
                {typeof item.userRating === 'number' ? item.userRating.toFixed(1) : '5.0'}
              </Text>
            </View>
          </View>
        </View>

        {/* Description */}
        {item.description && (
          <View style={styles.descriptionContainer}>
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          </View>
        )}

        {/* Footer avec statistiques */}
        <View style={styles.ticketFooter}>
          <View style={styles.footerStats}>
            <View style={styles.statItem}>
              <Ionicons name="checkmark-circle" size={12} color="rgba(255,255,255,0.7)" />
              <Text style={styles.statText}>Disponible</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="person" size={12} color="rgba(255,255,255,0.7)" />
              <Text style={styles.statText}>{item.userName || 'Utilisateur'}</Text>
            </View>
          </View>
          <View style={styles.exchangeIndicator}>
            <Ionicons name="swap-horizontal" size={16} color="rgba(255,255,255,0.9)" />
            <Text style={styles.exchangeText}>Échanger</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const getEventDisplayInfo = () => {
    switch (eventFilter) {
      case 'CAN_MAROC_2025':
        return { title: 'CAN MAROC 2025', color: '#800000', icon: '🇲🇦' };
      case 'CHAMPIONS_LEAGUE':
        return { title: 'LIGUE DES CHAMPIONS', color: '#059669', icon: '⚽' };
      case 'CLASSICO':
        return { title: 'EL CLASSICO', color: '#dc2626', icon: '🔥' };
      case 'WORLD_CUP_2026':
        return { title: 'WORLD CUP 2026', color: '#7c3aed', icon: '🌍' };
      default:
        return null;
    }
  };

  const eventInfo = getEventDisplayInfo();

  return (
    <View style={styles.container}>
      {/* Banner événement sélectionné */}
      {eventInfo && (
        <View style={[styles.eventBanner, { backgroundColor: eventInfo.color }]}>
          <Text style={styles.eventBannerText}>
            {eventInfo.icon} Recherche: {eventInfo.title}
          </Text>
          <TouchableOpacity onPress={() => {
            setEventFilter('');
            // Relancer la recherche sans filtre
            searchTickets();
          }}>
            <Ionicons name="close" size={20} color="white" />
          </TouchableOpacity>
        </View>
      )}
      
      {/* Barre de recherche */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un match, équipe, stade..."
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={searchTickets}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>
        
        <TouchableOpacity style={styles.searchButton} onPress={searchTickets}>
          <Ionicons name="search" size={20} color="white" />
        </TouchableOpacity>
      </View>
      
      {/* Filtres rapides */}
      <View style={styles.filtersContainer}>
        <TouchableOpacity 
          style={styles.filterChip}
          onPress={() => Alert.alert('Filtres', 'Fonctionnalité de filtres avancés à venir')}
        >
          <Ionicons name="options" size={16} color="#666" />
          <Text style={styles.filterText}>Plus</Text>
        </TouchableOpacity>
      </View>

      {/* Liste des billets */}
      <FlatList
        data={tickets.filter(t => !!t.id)}
        renderItem={TicketItem}
        keyExtractor={(item) => item.id!}
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search" size={48} color="#ccc" />
            <Text style={styles.emptyText}>
              {loading ? t('common.loading') : 
                eventInfo ? `Aucun billet pour ${eventInfo.title}` : 'Aucun billet trouvé'}
            </Text>
            {!loading && (
              <Text style={styles.emptySubtext}>
                {eventInfo ? 
                  `Vérifiez vos billets - ajoutez des matchs de "${eventInfo.title}" pour les voir ici` :
                  'Essayez de modifier vos critères de recherche'
                }
              </Text>
            )}
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchContainer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 30,
    paddingHorizontal: 20,
    marginRight: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
  },
  searchButton: {
    backgroundColor: '#007AFF',
    borderRadius: 30,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  filtersContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    marginRight: 10,
  },
  activeFilter: {
    backgroundColor: '#2196F3',
  },
  filterText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  activeFilterText: {
    color: 'white',
  },
  list: {
    flex: 1,
  },
  ticketCard: {
    // backgroundColor supprimé - utilise la couleur dynamique du composant
    margin: 12,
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
    overflow: 'hidden',
  },
  competitionBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  competitionBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  ticketHeader: {
    marginBottom: 16,
    marginTop: 8,
  },
  teamsContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    marginRight: 80, // Space for badges
  },
  teamName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    width: '100%',
  },
  vsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.8)',
    marginVertical: 4,
    textAlign: 'center',
  },
  matchTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginRight: 80, // Space for badge
  },
  matchInfo: {
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  stadiumText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    marginLeft: 6,
    flex: 1,
  },
  dateText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    marginLeft: 6,
  },
  seatSection: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  seatInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seatDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  seatText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    marginLeft: 6,
    fontWeight: '600',
  },
  userRating: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ratingText: {
    fontSize: 12,
    color: 'white',
    marginLeft: 4,
    fontWeight: 'bold',
  },
  descriptionContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  description: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 18,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  footerStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  statText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
    marginLeft: 4,
    fontWeight: '500',
  },
  exchangeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  exchangeText: {
    fontSize: 12,
    color: 'white',
    marginLeft: 4,
    fontWeight: '600',
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 15,
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  eventBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    margin: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  eventBannerText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default SearchScreen;
