import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator, TextInput, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { TicketService, Ticket } from '../../services/ticketService';
import { ExchangeService } from '../../services/exchangeService';
import { useGlobalToast } from '../../contexts/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { colors } from '../../theme';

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
    const unsub = TicketService.subscribePublicActiveTickets({ limit: 100 }, (tks) => {
      // Masquer les billets de type "Don" pour le moment
      const onlyExchange = (tks || []).filter(t => (t as any).category !== 'giveaway');
      setAllTickets(onlyExchange);
      setLoading(false);
    });
    return () => { unsub(); };
  }, []);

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

  const renderItem = ({ item }: { item: Ticket }) => (
    <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('TicketDetails', { ticketId: item.id! })}>
      <View style={styles.header}>        
        <Text style={styles.title} numberOfLines={1}>{item.match.homeTeam} vs {item.match.awayTeam}</Text>
      </View>
      <Text style={styles.stadium}>{item.match.stadium} • {new Date(item.match.date).toLocaleDateString('fr-FR')}</Text>
      <Text style={styles.seat}>Section {item.currentSeat.section} - Rangée {item.currentSeat.row}</Text>
      {!!item.desiredSeat && (
        <Text style={styles.desired}>Souhaite: Section {item.desiredSeat.section}{item.desiredSeat.row && ` / Rangée ${item.desiredSeat.row}`}</Text>
      )}
      <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
      {item.category === 'exchange' && (
        <TouchableOpacity style={styles.exchangeBtn} onPress={() => handleQuickExchange(item)}>
          <Ionicons name="swap-horizontal" size={16} color="white" />
          <Text style={styles.exchangeBtnText}>Proposer un échange</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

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
              <Ionicons name="location" size={16} color={colors.primary} />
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
              <Ionicons name="calendar" size={16} color={colors.primary} />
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
              <Ionicons name="calendar-outline" size={16} color={colors.primary} />
              <Text style={styles.quickSearchText}>Ce week-end</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => setFilters(prev => ({ ...prev, homeTeam: 'PSG' }))}
            >
              <Ionicons name="star" size={16} color={colors.primary} />
              <Text style={styles.quickSearchText}>PSG</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => setFilters(prev => ({ ...prev, homeTeam: 'OM' }))}
            >
              <Ionicons name="star" size={16} color={colors.primary} />
              <Text style={styles.quickSearchText}>OM</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickSearchButton}
              onPress={() => setFilters(prev => ({ ...prev, competition: 'Ligue 1' }))}
            >
              <Ionicons name="trophy" size={16} color={colors.primary} />
              <Text style={styles.quickSearchText}>Ligue 1</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Suggestions rapides */}
      {filters.searchText.length === 0 && suggestions.competitions.length > 0 && (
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
      )}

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
    padding: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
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
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  card: { backgroundColor: colors.surface, borderRadius:12, padding:14, marginBottom:14, shadowColor:'#000', shadowOpacity:0.06, shadowOffset:{width:0,height:2}, shadowRadius:4, elevation:2 },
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  quickSearchList: {
    paddingHorizontal: 16,
  },
  quickSearchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickSearchText: {
    marginLeft: 4,
    fontSize: 14,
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