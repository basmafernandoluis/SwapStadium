import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator, TextInput, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { TicketService, Ticket } from '../../services/ticketService';
import { ExchangeService } from '../../services/exchangeService';
import { useGlobalToast } from '../../contexts/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { colors } from '../../theme';
import { searchStore } from '../../store/searchStore';

// Interface pour les filtres de recherche
interface SearchFilters {
  searchText: string;
  competition?: string;
  stadium?: string;
  homeTeam?: string;
  awayTeam?: string;
  dateFrom?: string; // Date de début (ISO string)
  dateTo?: string;   // Date de fin (ISO string)
  sortBy: 'date' | 'relevance' | 'newest';
}

const PublicTicketsScreen: React.FC = () => {
  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    searchText: '',
    competition: '',
    stadium: '',
    homeTeam: '',
    awayTeam: '',
    dateFrom: '',
    dateTo: '',
    sortBy: 'newest'
  });

  // États pour les sélecteurs de date
  const [showDateFromPicker, setShowDateFromPicker] = useState(false);
  const [showDateToPicker, setShowDateToPicker] = useState(false);
  const [tempDateFrom, setTempDateFrom] = useState<Date | null>(null);
  const [tempDateTo, setTempDateTo] = useState<Date | null>(null);
  
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { showSuccess, showError } = useGlobalToast();
  const { user } = useAuth();

  // Fonctions utilitaires
  const resetFilters = () => {
    setFilters({
      searchText: '',
      competition: '',
      stadium: '',
      homeTeam: '',
      awayTeam: '',
      dateFrom: '',
      dateTo: '',
      sortBy: 'newest'
    });
  };

  // Fonction pour calculer le score de pertinence
  const calculateRelevanceScore = (ticket: Ticket, searchText: string): number => {
    if (!searchText.trim()) return 0;
    
    let score = 0;
    const search = searchText.toLowerCase();
    
    // Score basé sur les correspondances dans le titre/équipes (plus important)
    if (ticket.match.homeTeam.toLowerCase().includes(search)) score += 10;
    if (ticket.match.awayTeam.toLowerCase().includes(search)) score += 10;
    if (ticket.title.toLowerCase().includes(search)) score += 8;
    
    // Score basé sur la compétition
    if (ticket.match.competition.toLowerCase().includes(search)) score += 6;
    
    // Score basé sur le stade/ville
    if (ticket.match.stadium.toLowerCase().includes(search)) score += 4;
    
    // Score basé sur la description
    if (ticket.description.toLowerCase().includes(search)) score += 2;
    
    // Bonus pour les matchs récents
    const daysUntilMatch = Math.ceil((new Date(ticket.match.date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntilMatch <= 7) score += 3;
    else if (daysUntilMatch <= 30) score += 1;
    
    return score;
  };

  // Recherche multicritère focalisée
  const filteredTickets = useMemo(() => {
    let results = [...allTickets];

    // Filtrage par texte de recherche (équipes, stade, compétition)
    if (filters.searchText.trim()) {
      const searchTerms = filters.searchText.toLowerCase().trim().split(/\s+/);
      results = results.filter(ticket => {
        const searchableText = [
          ticket.match.homeTeam,
          ticket.match.awayTeam, 
          ticket.match.competition,
          ticket.match.stadium
        ].join(' ').toLowerCase();

        return searchTerms.every(term => searchableText.includes(term));
      });
    }

    // Filtrage par compétition spécifique
    if (filters.competition?.trim()) {
      results = results.filter(ticket => 
        ticket.match.competition.toLowerCase().includes(filters.competition!.toLowerCase())
      );
    }

    // Filtrage par stade spécifique
    if (filters.stadium?.trim()) {
      results = results.filter(ticket =>
        ticket.match.stadium.toLowerCase().includes(filters.stadium!.toLowerCase())
      );
    }

    // Filtrage par équipe domicile
    if (filters.homeTeam?.trim()) {
      results = results.filter(ticket =>
        ticket.match.homeTeam.toLowerCase().includes(filters.homeTeam!.toLowerCase())
      );
    }

    // Filtrage par équipe extérieure
    if (filters.awayTeam?.trim()) {
      results = results.filter(ticket =>
        ticket.match.awayTeam.toLowerCase().includes(filters.awayTeam!.toLowerCase())
      );
    }

    // Filtrage par plage de dates (entre deux dates)
    if (filters.dateFrom || filters.dateTo) {
      results = results.filter(ticket => {
        const ticketDate = new Date(ticket.match.date);
        
        if (filters.dateFrom && filters.dateTo) {
          const fromDate = new Date(filters.dateFrom);
          const toDate = new Date(filters.dateTo);
          return ticketDate >= fromDate && ticketDate <= toDate;
        } else if (filters.dateFrom) {
          const fromDate = new Date(filters.dateFrom);
          return ticketDate >= fromDate;
        } else if (filters.dateTo) {
          const toDate = new Date(filters.dateTo);
          return ticketDate <= toDate;
        }
        
        return true;
      });
    }

    // Tri des résultats
    results.sort((a, b) => {
      switch (filters.sortBy) {
        case 'date':
          return new Date(a.match.date).getTime() - new Date(b.match.date).getTime();
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'relevance':
          const scoreA = calculateRelevanceScore(a, filters.searchText);
          const scoreB = calculateRelevanceScore(b, filters.searchText);
          return scoreB - scoreA;
        default:
          return 0;
      }
    });

    return results;
  }, [allTickets, filters]);

  // Suggestions intelligentes de compétitions et villes
  const suggestions = useMemo(() => {
    const competitions = [...new Set(allTickets.map(t => t.match.competition))]
      .sort((a, b) => {
        // Tri par popularité (nombre de billets par compétition)
        const countA = allTickets.filter(t => t.match.competition === a).length;
        const countB = allTickets.filter(t => t.match.competition === b).length;
        return countB - countA;
      })
      .slice(0, 5);
      
    const cities = [...new Set(allTickets.map(t => {
      // Extraire la ville du nom du stade
      const stadium = t.match.stadium;
      return stadium.split(' ')[0]; // Première partie du nom
    }))]
      .sort((a, b) => {
        // Tri par popularité (nombre de matchs par ville)
        const countA = allTickets.filter(t => t.match.stadium.startsWith(a)).length;
        const countB = allTickets.filter(t => t.match.stadium.startsWith(b)).length;
        return countB - countA;
      })
      .slice(0, 5);
    
    return { competitions, cities };
  }, [allTickets]);

  // Recherche vocale (placeholder pour future implémentation)
  const handleVoiceSearch = () => {
    showSuccess('🎤 Recherche vocale bientôt disponible !');
  };

  // Sauvegarde des recherches récentes
  const saveRecentSearch = useCallback((searchText: string) => {
    if (searchText.trim().length > 2) {
      // TODO: Sauvegarder dans AsyncStorage
      console.log('Sauvegarde recherche:', searchText);
    }
  }, []);

  // Détection de géolocalisation pour suggestions locales
  const getNearbyEvents = useCallback(() => {
    // TODO: Implémenter géolocalisation
    showSuccess('📍 Recherche par géolocalisation bientôt disponible !');
  }, []);

  // Gestion des sélecteurs de date
  const handleDateFromChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDateFromPicker(false);
    }
    
    if (selectedDate) {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFilters(prev => ({ ...prev, dateFrom: formattedDate }));
      setTempDateFrom(selectedDate);
    }
  };

  const handleDateToChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDateToPicker(false);
    }
    
    if (selectedDate) {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFilters(prev => ({ ...prev, dateTo: formattedDate }));
      setTempDateTo(selectedDate);
    }
  };

  const openDateFromPicker = () => {
    const currentDate = filters.dateFrom ? new Date(filters.dateFrom) : new Date();
    setTempDateFrom(currentDate);
    setShowDateFromPicker(true);
  };

  const openDateToPicker = () => {
    const currentDate = filters.dateTo ? new Date(filters.dateTo) : new Date();
    setTempDateTo(currentDate);
    setShowDateToPicker(true);
  };

  const formatDisplayDate = (dateString: string) => {
    if (!dateString) return 'Sélectionner une date';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  useEffect(() => {
    setLoading(true);
    
    // Charger les vraies données avec le système de couleurs
    const unsub = TicketService.subscribePublicActiveTickets({ limit: 100 }, (tks) => {
      // Masquer les billets de type "Don" pour le moment
      const onlyExchange = (tks || []).filter(t => (t as any).category !== 'giveaway');
      setAllTickets(onlyExchange);
      setLoading(false);
    });
    
    return () => { unsub(); };
  }, []);

  // Intégration avec le système de store pour les événements depuis HomeScreen
  useFocusEffect(
    useCallback(() => {
      console.log('🔍 [PUBLICTICKETS] Screen focused - checking store parameters');
      const storeParams = searchStore.getFilters();
      console.log('🔍 [PUBLICTICKETS] Store parameters:', storeParams);
      
      if (storeParams.competitionFilter) {
        console.log('🔍 [PUBLICTICKETS] Applying competition filter:', storeParams.competitionFilter);
        setFilters(prev => ({
          ...prev,
          competition: storeParams.competitionFilter,
          searchText: storeParams.searchQuery || ''
        }));
        
        // Nettoyer les paramètres du store après utilisation
        console.log('🔍 [PUBLICTICKETS] Clearing store parameters');
        searchStore.clearFilters();
      }
    }, [])
  );

  const onRefresh = async () => {
    // Avec snapshot temps réel, pas besoin de refetch; on simule juste un spinner court
    setRefreshing(true);
    setTimeout(()=> setRefreshing(false), 400);
  };

  const handleQuickExchange = async (target: Ticket) => {
    try {
      if (!user) { showError('Connexion requise'); return; }
      const myTicketsRes = await TicketService.getMyTickets();
      const myActive = myTicketsRes.success && myTicketsRes.tickets?.find(t => t.status === 'active');
      if (!myActive) { showError('Aucun de vos billets actifs'); return; }
      if (!myActive.id || !target.id) { showError('Billet invalide'); return; }
      const existing = await (ExchangeService as any).findOpenRequest?.(myActive.id, target.id);
      if (existing?.success) { showError('Demande déjà existante'); return; }
      const res = await ExchangeService.createRequest(myActive.id, target.id, undefined);
      if (res.success) showSuccess('Demande envoyée ✅'); else showError(res.error || 'Erreur demande');
    } catch(e:any){
      console.error('Quick exchange error', e); showError('Erreur interne');
    }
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
    } else {
      return {
        gradient: ['#374151', '#4b5563'],
        icon: '⚽',
        badge: 'MATCH',
        badgeColor: '#6b7280'
      };
    }
  };

  const renderItem = ({ item }: { item: Ticket }) => {
    const compStyle = getCompetitionStyle(item.match.competition, item.match.homeTeam, item.match.awayTeam);
    
    return (
      <TouchableOpacity 
        style={[styles.card, { 
          backgroundColor: compStyle.gradient[0],
          borderLeftColor: compStyle.gradient[1],
          borderLeftWidth: 5
        }]}
        onPress={() => navigation.navigate('TicketDetails', { ticketId: item.id! })}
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

        {/* Header avec équipes sur même ligne - largeur complète */}
        <View style={{ 
          marginBottom: 14,
          marginTop: 0, // Réduit car le badge est maintenant au-dessus
          marginHorizontal: 12, // Réduit drastiquement pour plus d'espace
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {/* Conteneur horizontal pour les équipes */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            paddingHorizontal: 8
          }}>
            {/* Équipe domicile */}
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              paddingHorizontal: 8,
              paddingVertical: 10,
              borderRadius: 8,
              marginRight: 6,
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.3)',
              minHeight: 60, // Augmenté pour 2 lignes
              justifyContent: 'center'
            }}>
              <Text style={{ 
                color: 'white', 
                fontSize: 12, // Taille fixe lisible
                fontWeight: '700',
                textAlign: 'center', 
                textShadowColor: 'rgba(0, 0, 0, 0.6)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
                letterSpacing: 0.2,
                textTransform: 'uppercase',
                lineHeight: 15 // Espacement entre les lignes
              }} numberOfLines={2}>{item.match.homeTeam}</Text>
            </View>
            
            {/* Séparateur VS compact */}
            <View style={{
              backgroundColor: 'rgba(255, 255, 255, 0.3)',
              paddingHorizontal: 10, // Augmenté
              paddingVertical: 8, // Augmenté
              borderRadius: 10,
              marginHorizontal: 4,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 3,
              elevation: 3,
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.4)'
            }}>
              <Text style={{ 
                fontSize: 12, // Augmenté
                fontWeight: '900', 
                color: 'white',
                letterSpacing: 1,
                textShadowColor: 'rgba(0, 0, 0, 0.5)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 2
              }}>VS</Text>
            </View>
            
            {/* Équipe extérieure */}
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              paddingHorizontal: 8,
              paddingVertical: 10,
              borderRadius: 8,
              marginLeft: 6,
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.3)',
              minHeight: 60, // Augmenté pour 2 lignes
              justifyContent: 'center'
            }}>
              <Text style={{ 
                color: 'white', 
                fontSize: 12, // Taille fixe lisible
                fontWeight: '700',
                textAlign: 'center', 
                textShadowColor: 'rgba(0, 0, 0, 0.6)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
                letterSpacing: 0.2,
                textTransform: 'uppercase',
                lineHeight: 15 // Espacement entre les lignes
              }} numberOfLines={2}>{item.match.awayTeam}</Text>
            </View>
          </View>
        </View>

        {/* Informations du match - compacte pour laisser place aux équipes */}
        <View style={{ marginBottom: 14, marginTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
            <Ionicons name="location" size={13} color="rgba(255,255,255,0.8)" />
            <Text style={[styles.stadium, { 
              color: 'rgba(255,255,255,0.9)', 
              marginLeft: 5, 
              flex: 1,
              fontSize: 13, // Légèrement réduit pour faire de la place
              fontWeight: '500'
            }]} numberOfLines={1}>{item.match.stadium}</Text>
          </View>
          
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 5 }}>
            <Ionicons name="calendar" size={13} color="rgba(255,255,255,0.8)" />
            <Text style={[styles.stadium, { 
              color: 'rgba(255,255,255,0.9)', 
              marginLeft: 5,
              fontSize: 13, // Légèrement réduit
              fontWeight: '500'
            }]}>{new Date(item.match.date).toLocaleDateString('fr-FR')}</Text>
          </View>
          
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="ticket" size={13} color="rgba(255,255,255,0.8)" />
            <Text style={[styles.seat, { 
              color: 'rgba(255,255,255,0.8)', 
              marginLeft: 5,
              fontSize: 12, // Légèrement réduit
              fontWeight: '500'
            }]}>Section {item.currentSeat.section} - Rangée {item.currentSeat.row}</Text>
          </View>
        </View>

        {/* Description si présente */}
        {item.description && (
          <View style={{
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            padding: 10,
            borderRadius: 8,
            marginBottom: 10
          }}>
            <Text style={[styles.desc, { 
              color: 'rgba(255,255,255,0.9)',
              fontSize: 13,
              lineHeight: 18,
              fontStyle: 'italic'
            }]} numberOfLines={2}>{item.description}</Text>
          </View>
        )}
        {/* Bouton d'échange sobre et élégant */}
        {item.category === 'exchange' && (
          <TouchableOpacity 
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.2)', // Blanc semi-transparent sobre
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.4)', // Bordure subtile
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 20,
              marginTop: 10,
              marginHorizontal: 4,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.15,
              shadowRadius: 4,
              elevation: 3
            }} 
            onPress={() => handleQuickExchange(item)}
            activeOpacity={0.8}
          >            
            <Ionicons name="swap-horizontal" size={18} color="white" style={{ marginRight: 10 }} />
            
            <Text style={[styles.exchangeBtnText, { 
              fontSize: 15,
              fontWeight: '600',
              letterSpacing: 0.5,
              color: 'white'
            }]}>Proposer un échange</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>        
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loading}>Chargement des billets disponibles...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Barre de recherche */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher équipes, compétitions, stades..."
            value={filters.searchText}
            onChangeText={(text) => {
              setFilters(prev => ({ ...prev, searchText: text }));
              if (text.length > 2) saveRecentSearch(text);
            }}
            placeholderTextColor={colors.textSecondary}
            onSubmitEditing={() => {
              if (filters.searchText.trim()) {
                saveRecentSearch(filters.searchText);
                setFilters(prev => ({ ...prev, sortBy: 'relevance' }));
              }
            }}
          />
          {filters.searchText.length > 0 ? (
            <TouchableOpacity 
              onPress={() => setFilters(prev => ({ ...prev, searchText: '' }))}
              style={styles.clearButton}
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              onPress={handleVoiceSearch}
              style={styles.voiceButton}
            >
              <Ionicons name="mic" size={18} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
        
        <TouchableOpacity 
          style={styles.filterButton}
          onPress={() => setFiltersVisible(true)}
        >
          <Ionicons name="options" size={20} color={colors.primary} />
          {(filters.competition || filters.stadium || filters.homeTeam || filters.awayTeam || filters.dateFrom || filters.dateTo) && (
            <View style={styles.filterActiveDot} />
          )}
        </TouchableOpacity>
      </View>

      {/* Raccourcis de recherche rapide */}
      {filters.searchText.length === 0 && (
        <View style={styles.quickSearchContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickSearchList}>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={getNearbyEvents}
            >
              <Ionicons name="location" size={14} color={colors.primary} />
              <Text style={styles.quickSearchText}>Près de moi</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => {
                const today = new Date();
                const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
                setFilters(prev => ({ 
                  ...prev, 
                  dateFrom: today.toISOString().split('T')[0],
                  dateTo: nextWeek.toISOString().split('T')[0],
                  sortBy: 'date' 
                }));
              }}
            >
              <Ionicons name="calendar" size={14} color={colors.primary} />
              <Text style={styles.quickSearchText}>Cette semaine</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => {
                const today = new Date();
                const dayOfWeek = today.getDay(); // 0 = dimanche, 6 = samedi
                const daysUntilSaturday = (6 - dayOfWeek) % 7;
                const saturday = new Date(today.getTime() + daysUntilSaturday * 24 * 60 * 60 * 1000);
                const sunday = new Date(saturday.getTime() + 24 * 60 * 60 * 1000);
                setFilters(prev => ({ 
                  ...prev, 
                  dateFrom: saturday.toISOString().split('T')[0],
                  dateTo: sunday.toISOString().split('T')[0],
                  sortBy: 'date' 
                }));
              }}
            >
              <Ionicons name="calendar-outline" size={14} color={colors.primary} />
              <Text style={styles.quickSearchText}>Ce week-end</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => setFilters(prev => ({ ...prev, homeTeam: 'PSG' }))}
            >
              <Ionicons name="star" size={14} color={colors.primary} />
              <Text style={styles.quickSearchText}>PSG</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => setFilters(prev => ({ ...prev, homeTeam: 'OM' }))}
            >
              <Ionicons name="star" size={14} color={colors.primary} />
              <Text style={styles.quickSearchText}>OM</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => setFilters(prev => ({ ...prev, competition: 'Ligue 1' }))}
            >
              <Ionicons name="trophy" size={14} color={colors.primary} />
              <Text style={styles.quickSearchText}>Ligue 1</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Suggestions rapides - Supprimé pour plus d'espace vertical pour les cartes */}
      {/* {filters.searchText.length === 0 && suggestions.competitions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          <Text style={styles.suggestionsTitle}>Compétitions populaires</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsList}>
            {suggestions.competitions.map((comp, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionChip}
                onPress={() => setFilters(prev => ({ ...prev, competition: comp }))}
              >
                <Text style={styles.suggestionText}>{comp}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )} */}

      {/* Résultats */}
      <View style={styles.resultsContainer}>
        {filteredTickets.length > 0 && (
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsCount}>
              {filteredTickets.length} billet{filteredTickets.length > 1 ? 's' : ''} trouvé{filteredTickets.length > 1 ? 's' : ''}
            </Text>
            <TouchableOpacity 
              style={styles.sortButton}
              onPress={() => {
                const nextSort = filters.sortBy === 'newest' ? 'date' : 
                               filters.sortBy === 'date' ? 'relevance' : 'newest';
                setFilters(prev => ({ ...prev, sortBy: nextSort }));
              }}
            >
              <Ionicons name="swap-vertical" size={16} color={colors.primary} />
              <Text style={styles.sortText}>
                {filters.sortBy === 'newest' ? 'Plus récents' :
                 filters.sortBy === 'date' ? 'Par date' :
                 filters.sortBy === 'relevance' ? 'Pertinence' : 'Popularité'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loading}>Chargement des billets disponibles...</Text>
          </View>
        ) : filteredTickets.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="search" size={72} color={colors.border} />
            <Text style={styles.emptyTitle}>
              {filters.searchText || filters.competition || filters.stadium || filters.homeTeam || filters.awayTeam || filters.dateFrom || filters.dateTo ? 
                'Aucun résultat' : 'Aucun billet disponible'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {filters.searchText || filters.competition || filters.stadium || filters.homeTeam || filters.awayTeam || filters.dateFrom || filters.dateTo ?
                'Essayez de modifier vos critères de recherche.' :
                'Les autres utilisateurs n\'ont pas encore publié de billets actifs.'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredTickets}
            keyExtractor={(item) => item.id!}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      {/* Modal des filtres avancés */}
      <Modal
        visible={filtersVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setFiltersVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtres de recherche</Text>
              <TouchableOpacity onPress={() => setFiltersVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Compétition */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Compétition</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Ex: Ligue 1, Champions League..."
                  value={filters.competition || ''}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, competition: text || undefined }))}
                  placeholderTextColor={colors.textSecondary}
                />
              </View>

              {/* Stade */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Stade</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Ex: Stade de France, Vélodrome..."
                  value={filters.stadium || ''}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, stadium: text || undefined }))}
                  placeholderTextColor={colors.textSecondary}
                />
              </View>

              {/* Équipe domicile */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Équipe domicile</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Ex: PSG, OM, Lyon..."
                  value={filters.homeTeam || ''}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, homeTeam: text || undefined }))}
                  placeholderTextColor={colors.textSecondary}
                />
              </View>

              {/* Équipe extérieure */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Équipe extérieure</Text>
                <TextInput
                  style={styles.filterInput}
                  placeholder="Ex: Real Madrid, Barcelona..."
                  value={filters.awayTeam || ''}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, awayTeam: text || undefined }))}
                  placeholderTextColor={colors.textSecondary}
                />
              </View>

              {/* Plage de dates */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Période de match</Text>
                <View style={styles.dateRangeContainer}>
                  <View style={styles.dateInputContainer}>
                    <Text style={styles.dateLabel}>Du</Text>
                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={openDateFromPicker}
                    >
                      <Text style={[styles.datePickerText, !filters.dateFrom && styles.datePickerPlaceholder]}>
                        {formatDisplayDate(filters.dateFrom || '')}
                      </Text>
                      <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.dateInputContainer}>
                    <Text style={styles.dateLabel}>Au</Text>
                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={openDateToPicker}
                    >
                      <Text style={[styles.datePickerText, !filters.dateTo && styles.datePickerPlaceholder]}>
                        {formatDisplayDate(filters.dateTo || '')}
                      </Text>
                      <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.clearFiltersButton}
                onPress={resetFilters}
              >
                <Text style={styles.clearFiltersText}>Réinitialiser</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.applyButton}
                onPress={() => setFiltersVisible(false)}
              >
                <Text style={styles.applyButtonText}>Appliquer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Sélecteurs de date */}
      {showDateFromPicker && (
        <DateTimePicker
          value={tempDateFrom || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateFromChange}
          minimumDate={new Date()}
        />
      )}

      {showDateToPicker && (
        <DateTimePicker
          value={tempDateTo || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateToChange}
          minimumDate={tempDateFrom || new Date()}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex:1, backgroundColor: colors.background },
  
  // Recherche
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12, // Réduit de 16 à 12
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 20, // Réduit de 25 à 20
    paddingHorizontal: 12, // Réduit de 16 à 12
    paddingVertical: 8, // Réduit de 12 à 8
    marginRight: 10, // Réduit de 12 à 10
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
  },
  clearButton: {
    padding: 4,
  },
  filterButton: {
    padding: 12,
    borderRadius: 25,
    backgroundColor: colors.background,
    position: 'relative',
  },
  filterActiveDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  
  // Suggestions
  suggestionsContainer: {
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  suggestionsList: {
    flexDirection: 'row',
  },
  suggestionChip: {
    backgroundColor: colors.primary + '20',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  suggestionText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
  },
  
  // Résultats
  resultsContainer: {
    flex: 1,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12, // Réduit de 16 à 12
    paddingVertical: 8, // Réduit de 12 à 8
    backgroundColor: colors.surface,
  },
  resultsCount: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sortText: {
    fontSize: 13,
    color: colors.primary,
    marginLeft: 4,
  },
  
  // Liste
  center: { flex:1, alignItems:'center', justifyContent:'center', padding:24 },
  loading: { marginTop:12, color: colors.textSecondary },
  list: { padding:16 },
  card: { 
    backgroundColor: colors.surface, 
    borderRadius: 16, 
    padding: 14, // Légèrement réduit pour optimiser l'espace
    marginHorizontal: 12,
    marginBottom: 12, // Réduit pour plus de cartes visibles
    minHeight: 180, // Réduit de 200 à 180 pour optimiser l'espace
    shadowColor: '#000', 
    shadowOpacity: 0.12, 
    shadowOffset: { width: 0, height: 4 }, 
    shadowRadius: 8, 
    elevation: 6 
  },
  header: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:6 },
  title: { fontSize:16, fontWeight:'600', flex:1, marginRight:8, color: colors.textPrimary },
  categoryBadge:{ paddingHorizontal:8, paddingVertical:4, borderRadius:10 },
  categoryText:{ color:'white', fontSize:12, fontWeight:'600' },
  stadium:{ fontSize:13, color: colors.textSecondary, marginBottom:4 },
  seat:{ fontSize:13, color: colors.textPrimary, marginBottom:2 },
  desired:{ fontSize:12, color: colors.primary, marginBottom:4 },
  desc:{ fontSize:12, color: colors.textSecondary },
  exchangeBtn:{ marginTop:8, flexDirection:'row', alignItems:'center', backgroundColor: colors.primary, paddingVertical:8, paddingHorizontal:12, borderRadius:8, alignSelf:'flex-start' },
  exchangeBtnText:{ color:'white', marginLeft:6, fontSize:13, fontWeight:'600' },
  emptyTitle:{ marginTop:16, fontSize:18, fontWeight:'600', color: colors.textPrimary },
  emptySubtitle:{ marginTop:8, fontSize:14, color: colors.textSecondary, textAlign:'center' },
  
  // Modal des filtres
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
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
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalBody: {
    padding: 20,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  filterInput: {
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterOptionText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  filterOptionTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 12,
  },
  clearFiltersButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  clearFiltersText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '700',
  },
  voiceButton: {
    padding: 4,
  },
  quickSearchContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8, // Réduit de 12 à 8
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  quickSearchList: {
    paddingHorizontal: 12, // Réduit de 16 à 12
  },
  quickSearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10, // Réduit de 12 à 10
    paddingVertical: 4, // Réduit de 6 à 4
    borderRadius: 14, // Réduit de 16 à 14
    marginRight: 6, // Réduit de 8 à 6
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickSearchText: {
    marginLeft: 3, // Réduit de 4 à 3
    fontSize: 12, // Réduit de 14 à 12
    color: colors.textPrimary,
    fontWeight: '500',
  },
  dateRangeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInputContainer: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  dateInput: {
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  datePickerButton: {
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  datePickerText: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  datePickerPlaceholder: {
    color: colors.textSecondary,
  },
});

export default PublicTicketsScreen;