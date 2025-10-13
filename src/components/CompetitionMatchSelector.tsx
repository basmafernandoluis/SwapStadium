import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import FootballApiService, { 
  FootballCompetition, 
  FootballMatch, 
  FootballTeam 
} from '../services/footballApiService';

interface Props {
  visible: boolean;
  onClose: () => void;
  onMatchSelected: (match: FootballMatch) => void;
}

const CompetitionMatchSelector: React.FC<Props> = ({
  visible,
  onClose,
  onMatchSelected,
}) => {
  const [step, setStep] = useState<'competitions' | 'matches'>('competitions');
  const [loading, setLoading] = useState(false);
  const [competitions, setCompetitions] = useState<FootballCompetition[]>([]);
  const [matches, setMatches] = useState<FootballMatch[]>([]);
  const [selectedCompetition, setSelectedCompetition] = useState<FootballCompetition | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Compétitions populaires pré-configurées (fallback si API indisponible)
  const fallbackCompetitions: FootballCompetition[] = [
    {
      id: 2021,
      name: 'Premier League',
      code: 'PL',
      type: 'LEAGUE',
      area: { id: 2072, name: 'England', code: 'ENG' }
    },
    {
      id: 2014,
      name: 'Primera División',
      code: 'PD',
      type: 'LEAGUE',
      area: { id: 2224, name: 'Spain', code: 'ESP' }
    },
    {
      id: 2015,
      name: 'Ligue 1',
      code: 'FL1',
      type: 'LEAGUE',
      area: { id: 2081, name: 'France', code: 'FRA' }
    },
    {
      id: 2019,
      name: 'Serie A',
      code: 'SA',
      type: 'LEAGUE',
      area: { id: 2114, name: 'Italy', code: 'ITA' }
    },
    {
      id: 2002,
      name: 'Bundesliga',
      code: 'BL1',
      type: 'LEAGUE',
      area: { id: 2088, name: 'Germany', code: 'GER' }
    },
    {
      id: 2001,
      name: 'UEFA Champions League',
      code: 'CL',
      type: 'CUP',
      area: { id: 2077, name: 'Europe', code: 'EUR' }
    },
  ];

  useEffect(() => {
    if (visible) {
      loadCompetitions();
    } else {
      // Reset state when modal closes
      setStep('competitions');
      setSelectedCompetition(null);
      setMatches([]);
      setSearchQuery('');
      setError(null);
    }
  }, [visible]);

  const loadCompetitions = async () => {
    setLoading(true);
    setError(null);
    
    try {
      if (!FootballApiService.isApiKeyConfigured()) {
        // Utiliser les compétitions de fallback
        setCompetitions(fallbackCompetitions);
        setError('API non configurée - Données limitées disponibles');
      } else {
        const comps = await FootballApiService.getPopularCompetitions();
        setCompetitions(comps);
      }
    } catch (error: any) {
      console.error('Erreur chargement compétitions:', error);
      // En cas d'erreur, utiliser le fallback
      setCompetitions(fallbackCompetitions);
      setError('Erreur API - Utilisation des données de base');
    } finally {
      setLoading(false);
    }
  };

  const loadMatches = async (competition: FootballCompetition) => {
    setLoading(true);
    setError(null);
    
    try {
      if (!FootballApiService.isApiKeyConfigured()) {
        throw new Error('Clé API requise pour récupérer les matchs');
      }

      // Récupérer les matchs des 60 prochains jours
      const dateFrom = new Date().toISOString().split('T')[0];
      const dateTo = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      const matchList = await FootballApiService.getMatchesByCompetition(competition.id, {
        dateFrom,
        dateTo,
        status: 'SCHEDULED'
      });
      
      setMatches(matchList);
      setSelectedCompetition(competition);
      setStep('matches');
    } catch (error: any) {
      console.error('Erreur chargement matchs:', error);
      if (error.message.includes('Clé API')) {
        Alert.alert(
          'API requise',
          'Pour récupérer les vrais matchs, configurez votre clé API Football-Data.org dans footballApiService.ts',
          [
            { text: 'OK', style: 'cancel' },
            { text: 'Utiliser données de test', onPress: () => generateTestMatches(competition) }
          ]
        );
      } else {
        setError(`Erreur: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Génère des matchs de test pour la démonstration
  const generateTestMatches = (competition: FootballCompetition) => {
    const testTeams = [
      { id: 1, name: 'Paris Saint-Germain', shortName: 'PSG', tla: 'PSG', area: { id: 1, name: 'France', code: 'FRA' }, venue: 'Parc des Princes' },
      { id: 2, name: 'Olympique de Marseille', shortName: 'Marseille', tla: 'OM', area: { id: 1, name: 'France', code: 'FRA' }, venue: 'Stade Vélodrome' },
      { id: 3, name: 'Olympique Lyonnais', shortName: 'Lyon', tla: 'OL', area: { id: 1, name: 'France', code: 'FRA' }, venue: 'Groupama Stadium' },
      { id: 4, name: 'AS Monaco', shortName: 'Monaco', tla: 'MON', area: { id: 1, name: 'France', code: 'FRA' }, venue: 'Stade Louis II' },
      { id: 5, name: 'LOSC Lille', shortName: 'Lille', tla: 'LOSC', area: { id: 1, name: 'France', code: 'FRA' }, venue: 'Stade Pierre-Mauroy' },
      { id: 6, name: 'OGC Nice', shortName: 'Nice', tla: 'NICE', area: { id: 1, name: 'France', code: 'FRA' }, venue: 'Allianz Riviera' },
    ];

    const testMatches: FootballMatch[] = [];
    const today = new Date();

    for (let i = 1; i <= 10; i++) {
      const matchDate = new Date(today.getTime() + i * 7 * 24 * 60 * 60 * 1000); // Matches chaque semaine
      const homeTeam = testTeams[Math.floor(Math.random() * testTeams.length)];
      let awayTeam = testTeams[Math.floor(Math.random() * testTeams.length)];
      
      // Assurer que l'équipe extérieure est différente
      while (awayTeam.id === homeTeam.id) {
        awayTeam = testTeams[Math.floor(Math.random() * testTeams.length)];
      }

      testMatches.push({
        id: parseInt(`${competition.id}${i}`), // ID unique basé sur la compétition
        utcDate: matchDate.toISOString(),
        status: 'SCHEDULED',
        matchday: i,
        stage: 'REGULAR_SEASON',
        lastUpdated: new Date().toISOString(),
        homeTeam,
        awayTeam,
        score: {
          duration: 'REGULAR',
          fullTime: { home: undefined, away: undefined },
          halfTime: { home: undefined, away: undefined }
        },
        competition: {
          id: competition.id,
          name: competition.name,
          code: competition.code,
          type: competition.type,
        },
        venue: homeTeam.venue
      });
    }

    setMatches(testMatches);
    setSelectedCompetition(competition);
    setStep('matches');
    setError('Données de test utilisées - Configurez l\'API pour de vraies données');
  };

  const handleMatchSelect = (match: FootballMatch) => {
    onMatchSelected(match);
    onClose();
  };

  const filteredItems = () => {
    if (step === 'competitions') {
      return competitions.filter(comp => 
        comp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        comp.code.toLowerCase().includes(searchQuery.toLowerCase())
      );
    } else {
      return matches.filter(match =>
        match.homeTeam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.awayTeam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.homeTeam.shortName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.awayTeam.shortName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
  };

  const renderCompetition = ({ item }: { item: FootballCompetition }) => (
    <TouchableOpacity
      style={styles.listItem}
      onPress={() => loadMatches(item)}
    >
      <View style={styles.competitionInfo}>
        {item.emblem && (
          <Image source={{ uri: item.emblem }} style={styles.competitionLogo} />
        )}
        <View style={styles.competitionTextContainer}>
          <Text style={styles.competitionName}>{item.name}</Text>
          <Text style={styles.competitionDetails}>{item.area.name} • {item.type}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#666" />
    </TouchableOpacity>
  );

  const renderMatch = ({ item }: { item: FootballMatch }) => {
    const { date, time } = FootballApiService.formatMatchDate(item.utcDate);
    
    return (
      <TouchableOpacity
        style={styles.listItem}
        onPress={() => handleMatchSelect(item)}
      >
        <View style={styles.matchInfo}>
          <View style={styles.matchHeader}>
            <Text style={styles.matchDate}>{date} • {time}</Text>
            <Text style={styles.matchday}>J{item.matchday}</Text>
          </View>
          
          <View style={styles.teamsContainer}>
            <View style={styles.teamContainer}>
              {item.homeTeam.crest && (
                <Image source={{ uri: item.homeTeam.crest }} style={styles.teamLogo} />
              )}
              <Text style={styles.teamName} numberOfLines={1}>{item.homeTeam.shortName || item.homeTeam.name}</Text>
            </View>
            
            <Text style={styles.vsText}>vs</Text>
            
            <View style={styles.teamContainer}>
              {item.awayTeam.crest && (
                <Image source={{ uri: item.awayTeam.crest }} style={styles.teamLogo} />
              )}
              <Text style={styles.teamName} numberOfLines={1}>{item.awayTeam.shortName || item.awayTeam.name}</Text>
            </View>
          </View>
          
          {item.venue && (
            <View style={styles.venueContainer}>
              <Ionicons name="location" size={14} color="#666" />
              <Text style={styles.venueText}>{item.venue}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {step === 'matches' && (
              <TouchableOpacity
                onPress={() => setStep('competitions')}
                style={styles.backButton}
              >
                <Ionicons name="arrow-back" size={24} color="#2196F3" />
              </TouchableOpacity>
            )}
          </View>
          
          <Text style={styles.headerTitle}>
            {step === 'competitions' ? 'Compétitions' : selectedCompetition?.name}
          </Text>
          
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Error banner */}
        {error && (
          <View style={styles.errorBanner}>
            <Ionicons name="warning" size={16} color="#ff9800" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Search bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={step === 'competitions' ? 'Rechercher une compétition...' : 'Rechercher un match...'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2196F3" />
            <Text style={styles.loadingText}>
              {step === 'competitions' ? 'Chargement des compétitions...' : 'Chargement des matchs...'}
            </Text>
          </View>
        ) : step === 'competitions' ? (
          <FlatList
            data={filteredItems() as FootballCompetition[]}
            keyExtractor={(item, index) => `comp-${item.id}-${Date.now()}-${index}`}
            renderItem={renderCompetition}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="football" size={48} color="#ccc" />
                <Text style={styles.emptyText}>
                  {searchQuery ? 'Aucun résultat trouvé' : 'Aucune donnée disponible'}
                </Text>
                {!FootballApiService.isApiKeyConfigured() && (
                  <TouchableOpacity 
                    style={styles.configButton}
                    onPress={FootballApiService.showApiKeyAlert}
                  >
                    <Text style={styles.configButtonText}>Configurer l'API</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
          />
        ) : (
          <FlatList
            data={filteredItems() as FootballMatch[]}
            keyExtractor={(item, index) => `match-${item.id}-${item.utcDate}-${Date.now()}-${index}`}
            renderItem={renderMatch}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="football" size={48} color="#ccc" />
                <Text style={styles.emptyText}>
                  {searchQuery ? 'Aucun résultat trouvé' : 'Aucune donnée disponible'}
                </Text>
              </View>
            }
          />
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerLeft: {
    width: 40,
    alignItems: 'flex-start',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3e0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ffcc02',
  },
  errorText: {
    fontSize: 12,
    color: '#f57c00',
    marginLeft: 8,
    flex: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  listContainer: {
    paddingHorizontal: 16,
  },
  listItem: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  competitionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  competitionLogo: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  competitionTextContainer: {
    flex: 1,
  },
  competitionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  competitionDetails: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  matchInfo: {
    flex: 1,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  matchDate: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  matchday: {
    fontSize: 12,
    color: '#2196F3',
    fontWeight: '600',
  },
  teamsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  teamContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  teamLogo: {
    width: 20,
    height: 20,
    marginRight: 6,
  },
  teamName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  vsText: {
    fontSize: 12,
    color: '#999',
    marginHorizontal: 8,
    fontWeight: '500',
  },
  venueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  venueText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 16,
  },
  configButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 12,
  },
  configButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default CompetitionMatchSelector;