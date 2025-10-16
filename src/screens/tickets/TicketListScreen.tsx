import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TicketService, Ticket } from '../../servi              <Text style={{ 
                color: 'white', 
                fontSize: 12, // Taille fixe lisible
                fontWeight: 'bold', 
                textAlign: 'center', 
                textShadowColor: 'rgba(0, 0, 0, 0.4)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
                letterSpacing: 0.3,
                lineHeight: 15 // Espacement entre les lignes
              }} numberOfLines={2}>
                {item.match.awayTeam}
              </Text>rvice';

interface TicketListScreenProps {
  navigation: any;
}

const TicketListScreen: React.FC<TicketListScreenProps> = ({ navigation }) => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
    } else {
      return {
        gradient: ['#374151', '#4b5563'],
        icon: '⚽',
        badge: 'MATCH',
        badgeColor: '#6b7280'
      };
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const result = await TicketService.getMyTickets();
      
      if (result.success && result.tickets) {
        setTickets(result.tickets);
      } else {
        Alert.alert('Erreur', result.error || 'Impossible de charger les tickets');
      }
    } catch (error) {
      console.error('Erreur chargement tickets:', error);
      Alert.alert('Erreur', 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTickets();
    setRefreshing(false);
  };

  const handleDeleteTicket = (ticketId: string) => {
    Alert.alert(
      'Supprimer le ticket',
      'Êtes-vous sûr de vouloir supprimer ce ticket ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Supprimer', 
          style: 'destructive',
          onPress: () => deleteTicket(ticketId)
        }
      ]
    );
  };

  const deleteTicket = async (ticketId: string) => {
    try {
      const result = await TicketService.deleteTicket(ticketId);
      
      if (result.success) {
        setTickets(prev => prev.filter(t => t.id !== ticketId));
        Alert.alert('Succès', 'Ticket supprimé avec succès');
      } else {
        Alert.alert('Erreur', result.error || 'Impossible de supprimer le ticket');
      }
    } catch (error) {
      console.error('Erreur suppression:', error);
      Alert.alert('Erreur', 'Erreur lors de la suppression');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#4CAF50';
      case 'completed': return '#2196F3';
      case 'cancelled': return '#FF5722';
      case 'expired': return '#9E9E9E';
      default: return '#757575';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Actif';
      case 'completed': return 'Terminé';
      case 'cancelled': return 'Annulé';
      case 'expired': return 'Expiré';
      default: return status;
    }
  };

  const renderTicketItem = ({ item }: { item: Ticket }) => {
    const compStyle = getCompetitionStyle(item.match.competition, item.match.homeTeam, item.match.awayTeam);
    
    return (
      <TouchableOpacity 
        style={[styles.ticketCard, { 
          backgroundColor: compStyle.gradient[0],
          borderLeftColor: compStyle.gradient[1],
          borderLeftWidth: 5
        }]}
        onPress={() => navigation.navigate('TicketDetails', { ticketId: item.id })}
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

        {/* Badge de statut */}
        <View style={{ 
          position: 'absolute', 
          top: 12, 
          left: 12, 
          backgroundColor: getStatusColor(item.status), 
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
          }}>{getStatusText(item.status)}</Text>
        </View>

        {/* Équipes sur même ligne - optimisé pour TicketListScreen largeur complète */}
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
            width: '100%'
          }}>
            {/* Équipe domicile avec icône */}
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              paddingHorizontal: 8,
              paddingVertical: 10,
              borderRadius: 8,
              marginRight: 3,
              minHeight: 55, // Augmenté pour 2 lignes
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <Text style={{ 
                color: 'white', 
                fontSize: 12, // Taille fixe lisible
                fontWeight: 'bold', 
                textAlign: 'center', 
                textShadowColor: 'rgba(0, 0, 0, 0.4)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
                letterSpacing: 0.3,
                lineHeight: 15 // Espacement entre les lignes
              }} numberOfLines={2}>
                {compStyle.icon} {item.match.homeTeam}
              </Text>
            </View>
            
            {/* Séparateur VS */}
            <View style={{
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              paddingHorizontal: 6,
              paddingVertical: 4,
              borderRadius: 8,
              marginHorizontal: 3
            }}>
              <Text style={{ 
                fontSize: 10,
                fontWeight: 'bold', 
                color: 'white',
                letterSpacing: 1
              }}>VS</Text>
            </View>
            
            {/* Équipe extérieure */}
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              paddingHorizontal: 8,
              paddingVertical: 10,
              borderRadius: 8,
              marginLeft: 3,
              minHeight: 55, // Augmenté pour 2 lignes
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <Text style={{ 
                color: 'white', 
                fontSize: 14, // Augmenté pour plus de visibilité
                fontWeight: 'bold', 
                textAlign: 'center', 
                textShadowColor: 'rgba(0, 0, 0, 0.4)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
                letterSpacing: 0.3
              }} numberOfLines={1} adjustsFontSizeToFit={true}>
                {item.match.awayTeam}
              </Text>
            </View>
          </View>
        </View>
        
        {/* Informations du match */}
        <Text style={{ 
          color: 'rgba(255,255,255,0.9)', 
          fontSize: 14,
          fontWeight: '500',
          marginBottom: 12,
          textAlign: 'center'
        }}>
          {TicketService.formatMatch(item.match)}
        </Text>
        
        {/* Informations des places - compact */}
        <View style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Ionicons name="ticket" size={12} color="rgba(255,255,255,0.8)" />
            <Text style={{ 
              color: 'rgba(255,255,255,0.8)', 
              marginLeft: 4,
              fontSize: 12,
              fontWeight: '500'
            }}>Actuelle: {TicketService.formatSeat(item.currentSeat)}</Text>
          </View>
          
          {item.desiredSeat && (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="heart" size={12} color="rgba(255,255,255,0.8)" />
              <Text style={{ 
                color: 'rgba(255,255,255,0.8)', 
                marginLeft: 4,
                fontSize: 12,
                fontWeight: '500'
              }}>Désirée: {TicketService.formatSeat(item.desiredSeat)}</Text>
            </View>
          )}
        </View>
        
        {/* Footer */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ 
            color: 'rgba(255,255,255,0.7)', 
            fontSize: 11,
          }}>
            Créé le {item.createdAt.toLocaleDateString('fr-FR')}
          </Text>
          <TouchableOpacity
            onPress={() => handleDeleteTicket(item.id!)}
            style={{ 
              backgroundColor: 'rgba(255, 87, 34, 0.2)',
              padding: 8,
              borderRadius: 8
            }}
          >
            <Ionicons name="trash-outline" size={16} color="#FF5722" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Chargement des tickets...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Tickets</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('TicketAdd')}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {tickets.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="ticket-outline" size={64} color="#BDBDBD" />
          <Text style={styles.emptyText}>Aucun ticket trouvé</Text>
          <Text style={styles.emptySubtext}>
            Créez votre premier ticket d'échange
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('TicketAdd')}
          >
            <Text style={styles.createButtonText}>Créer un ticket</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={tickets}
          renderItem={renderTicketItem}
          keyExtractor={(item) => item.id!}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#007AFF',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  listContainer: {
    padding: 16,
  },
  ticketCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ticketTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  matchText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
    marginBottom: 12,
  },
  seatInfo: {
    marginBottom: 12,
  },
  seatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  seatLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  seatValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  deleteButton: {
    padding: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 32,
  },
  createButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 25,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TicketListScreen;
