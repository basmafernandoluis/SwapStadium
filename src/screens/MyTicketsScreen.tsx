import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

// Interface de base pour les billets
interface Ticket {
  id?: string;
  match: {
    homeTeam: string;
    awayTeam: string;
    stadium: string;
    competition: string;
    date: string;
  };
  currentSeat: {
    section: string;
    row: string;
  };
  description: string;
  userRating?: number;
  status?: string;
}

const MyTicketsScreen = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation();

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

  const loadMyTickets = async () => {
    try {
      setLoading(true);
      
      // Données d'exemple pour mes billets
      const myTickets: Ticket[] = [
        {
          id: 'my1',
          match: {
            homeTeam: 'Maroc',
            awayTeam: 'Égypte',
            stadium: 'Stade Mohammed V',
            competition: 'CAN 2025 Finale',
            date: '2025-02-28'
          },
          currentSeat: { section: 'VIP', row: '1' },
          description: 'Mon billet pour la finale CAN !',
          userRating: 5.0,
          status: 'confirmed'
        },
        {
          id: 'my2',
          match: {
            homeTeam: 'Real Madrid',
            awayTeam: 'PSG',
            stadium: 'Santiago Bernabéu',
            competition: 'Champions League',
            date: '2025-03-15'
          },
          currentSeat: { section: 'Tribune', row: '15' },
          description: 'Match retour 1/8 finale',
          userRating: 4.5,
          status: 'pending_exchange'
        },
        {
          id: 'my3',
          match: {
            homeTeam: 'Manchester City',
            awayTeam: 'Liverpool',
            stadium: 'Etihad Stadium',
            competition: 'Premier League',
            date: '2025-03-20'
          },
          currentSeat: { section: 'Kop', row: '20' },
          description: 'Derby anglais historique',
          userRating: 4.8,
          status: 'available_for_exchange'
        }
      ];

      setTickets(myTickets);
    } catch (error) {
      console.error('Erreur lors du chargement:', error);
      Alert.alert('Erreur', 'Erreur lors du chargement de vos billets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyTickets();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMyTickets();
    setRefreshing(false);
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'confirmed':
        return { text: 'CONFIRMÉ', color: '#10b981' };
      case 'pending_exchange':
        return { text: 'EN ÉCHANGE', color: '#f59e0b' };
      case 'available_for_exchange':
        return { text: 'DISPONIBLE', color: '#3b82f6' };
      default:
        return { text: 'BILLET', color: '#6b7280' };
    }
  };

  const TicketItem = ({ item }: { item: Ticket }) => {
    const compStyle = getCompetitionStyle(item.match.competition, item.match.homeTeam, item.match.awayTeam);
    const statusBadge = getStatusBadge(item.status);
    
    return (
      <TouchableOpacity 
        style={[styles.ticketCard, { 
          backgroundColor: compStyle.gradient[0],
          borderLeftColor: compStyle.gradient[1],
          borderLeftWidth: 5
        }]}
        onPress={() => {
          if (item.id) {
            Alert.alert('Mes billets', `Gérer le billet ${item.id}`);
          }
        }}
        activeOpacity={0.8}
      >
        {/* Badge de compétition */}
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

        {/* Badge de statut */}
        <View style={{ 
          position: 'absolute', 
          top: 45, 
          right: 12, 
          backgroundColor: statusBadge.color, 
          paddingHorizontal: 8, 
          paddingVertical: 4, 
          borderRadius: 12
        }}>
          <Text style={{ 
            color: 'white', 
            fontSize: 10, 
            fontWeight: '600'
          }}>{statusBadge.text}</Text>
        </View>

        <View style={styles.ticketHeader}>
          <Text style={[styles.matchTitle, { color: 'white', marginRight: 100 }]} numberOfLines={1}>
            {compStyle.icon} {item.match.homeTeam} vs {item.match.awayTeam}
          </Text>
        </View>

        <Text style={[styles.stadiumText, { color: 'rgba(255,255,255,0.9)' }]}>{item.match.stadium}</Text>
        <Text style={[styles.dateText, { color: 'rgba(255,255,255,0.8)' }]}>
          {new Date(item.match.date).toLocaleDateString('fr-FR')}
        </Text>

        <View style={styles.seatInfo}>
          <Text style={[styles.seatText, { color: 'rgba(255,255,255,0.8)' }]}>
            Section {item.currentSeat.section} - Rangée {item.currentSeat.row}
          </Text>
          <View style={styles.userInfo}>
            <View style={styles.userRating}>
              <Ionicons name="star" size={12} color="#FFD700" />
              <Text style={[styles.ratingText, { color: 'rgba(255,255,255,0.7)' }]}>
                {typeof item.userRating === 'number' ? item.userRating.toFixed(1) : '5.0'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.description, { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={2}>
          {item.description}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* En-tête */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Billets</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => Alert.alert('Nouveau', 'Ajouter un nouveau billet')}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Statistiques rapides */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: '#10b981' }]}>
          <Text style={styles.statNumber}>1</Text>
          <Text style={styles.statLabel}>Confirmé</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#f59e0b' }]}>
          <Text style={styles.statNumber}>1</Text>
          <Text style={styles.statLabel}>En échange</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: '#3b82f6' }]}>
          <Text style={styles.statNumber}>1</Text>
          <Text style={styles.statLabel}>Disponible</Text>
        </View>
      </View>

      {/* Liste des billets */}
      <FlatList
        data={tickets}
        renderItem={TicketItem}
        keyExtractor={(item) => item.id!}
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="ticket" size={48} color="#ccc" />
            <Text style={styles.emptyText}>
              {loading ? 'Chargement...' : 'Aucun billet'}
            </Text>
            {!loading && (
              <Text style={styles.emptySubtext}>
                Ajoutez vos premiers billets pour commencer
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#2196F3',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: 'white',
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  statLabel: {
    fontSize: 12,
    color: 'white',
    marginTop: 5,
  },
  list: {
    flex: 1,
  },
  ticketCard: {
    backgroundColor: 'white',
    margin: 10,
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
    color: '#333',
    flex: 1,
  },
  stadiumText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  seatInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  seatText: {
    fontSize: 13,
    color: '#888',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 2,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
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
});

export default MyTicketsScreen;