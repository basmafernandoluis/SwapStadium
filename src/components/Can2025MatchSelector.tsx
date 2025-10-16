import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  FlatList
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import {
  CAN_2025_MATCHES,
  Can2025Match,
  formatMatchName,
  formatMatchForTicket,
  getTeamById,
  getStadiumById,
  getMatchesByGroup,
  getMatchesByPhase
} from '../data/can2025Data';

interface Can2025MatchSelectorProps {
  onMatchSelect: (matchData: {
    homeTeam: string;
    awayTeam: string;
    stadium: string;
    competition: string;
    date: string;
    time: string;
    city: string;
  }) => void;
  selectedMatch?: Can2025Match | null;
}

export const Can2025MatchSelector: React.FC<Can2025MatchSelectorProps> = ({
  onMatchSelect,
  selectedMatch
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'GROUP' | 'ALL_FINALS' | 'ROUND_16' | 'QUARTER' | 'SEMI' | 'THIRD_PLACE' | 'FINAL'>('GROUP');
  const [selectedGroup, setSelectedGroup] = useState<'A' | 'B' | 'C' | 'D' | 'E' | 'F'>('A');

  const filters = [
    { key: 'GROUP', label: 'Groupes' },
    { key: 'ALL_FINALS', label: 'Toutes Finales' },
    { key: 'ROUND_16', label: '8èmes' },
    { key: 'QUARTER', label: 'Quarts' },
    { key: 'SEMI', label: 'Demi' },
    { key: 'THIRD_PLACE', label: '3e place' },
    { key: 'FINAL', label: 'Finale' }
  ] as const;
  
  const groups = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

  const getFilteredMatches = (): Can2025Match[] => {
    if (selectedFilter === 'GROUP') {
      return getMatchesByGroup(selectedGroup);
    } else if (selectedFilter === 'ALL_FINALS') {
      // Retourner tous les matchs des phases finales
      const allFinalsPhases: Array<'ROUND_16' | 'QUARTER' | 'SEMI' | 'THIRD_PLACE' | 'FINAL'> = 
        ['ROUND_16', 'QUARTER', 'SEMI', 'THIRD_PLACE', 'FINAL'];
      return allFinalsPhases.flatMap(phase => getMatchesByPhase(phase))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    } else {
      return getMatchesByPhase(selectedFilter as 'ROUND_16' | 'QUARTER' | 'SEMI' | 'THIRD_PLACE' | 'FINAL');
    }
  };

  const handleMatchSelection = (match: Can2025Match) => {
    const matchData = formatMatchForTicket(match);
    if (matchData) {
      onMatchSelect(matchData);
      setModalVisible(false);
    }
  };

  const renderMatchItem = ({ item }: { item: Can2025Match }) => {
    const stadium = getStadiumById(item.stadium);
    if (!stadium) return null;

    // Fonction pour formater les désignations d'équipes
    const formatTeamDisplay = (teamId: string): { name: string; flag: string } => {
      // Équipes connues (phase de groupes)
      const knownTeam = getTeamById(teamId);
      if (knownTeam) {
        return { name: knownTeam.name, flag: knownTeam.flag };
      }
      
      // Désignations pour phases finales
      if (teamId.match(/^[1-3][A-F]$/)) {
        return { name: `${teamId[0]}er Groupe ${teamId[1]}`, flag: '🏆' };
      }
      if (teamId.match(/^[1-3][A-F]\/[A-F]\/[A-F]$/)) {
        return { name: `3e ${teamId.slice(1)}`, flag: '🥉' };
      }
      if (teamId.match(/^W\d+$/)) {
        return { name: `Vainqueur M${teamId.slice(1)}`, flag: '🏅' };
      }
      if (teamId.match(/^L\d+$/)) {
        return { name: `Perdant M${teamId.slice(1)}`, flag: '🥈' };
      }
      
      return { name: teamId, flag: '⚽' };
    };

    const homeTeam = formatTeamDisplay(item.homeTeam);
    const awayTeam = formatTeamDisplay(item.awayTeam);

    const matchDate = new Date(item.date);
    const formattedDate = matchDate.toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit'
    });

    const phaseLabels: Record<string, string> = {
      'GROUP': `Groupe ${item.group}`,
      'ROUND_16': 'Huitièmes de Finale',
      'QUARTER': 'Quarts de Finale',
      'SEMI': 'Demi-Finales',
      'THIRD_PLACE': 'Petite Finale',
      'FINAL': 'FINALE'
    };

    return (
      <TouchableOpacity
        style={[styles.matchItem, item.phase !== 'GROUP' && styles.matchItemFinals]}
        onPress={() => handleMatchSelection(item)}
      >
        <View style={styles.matchHeader}>
          <Text style={styles.matchNumber}>Match {item.matchNumber}</Text>
          <Text style={[styles.matchGroup, item.phase !== 'GROUP' && styles.matchPhase]}>
            {phaseLabels[item.phase] || item.phase}
          </Text>
        </View>
        
        <View style={styles.teamsContainer}>
          <View style={styles.teamRow}>
            <Text style={styles.teamFlag}>{homeTeam.flag}</Text>
            <Text style={[styles.teamName, item.phase !== 'GROUP' && styles.teamNameFinals]} numberOfLines={2}>
              {homeTeam.name}
            </Text>
          </View>
          <Text style={styles.versus}>VS</Text>
          <View style={styles.teamRow}>
            <Text style={styles.teamFlag}>{awayTeam.flag}</Text>
            <Text style={[styles.teamName, item.phase !== 'GROUP' && styles.teamNameFinals]} numberOfLines={2}>
              {awayTeam.name}
            </Text>
          </View>
        </View>
        
        <View style={styles.matchDetails}>
          <Text style={styles.matchDate}>{formattedDate} • {item.time}</Text>
          <Text style={styles.stadium}>{stadium.name}, {stadium.city}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFilters = () => (
    <View style={styles.filterContainer}>
      {/* Sélection de phase */}
      <View style={styles.phaseFilters}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {filters.map(filter => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.phaseButton,
                selectedFilter === filter.key && styles.phaseButtonActive
              ]}
              onPress={() => setSelectedFilter(filter.key)}
            >
              <Text style={[
                styles.phaseButtonText,
                selectedFilter === filter.key && styles.phaseButtonTextActive
              ]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Sélection de groupe (uniquement pour la phase de groupes) */}
      {selectedFilter === 'GROUP' && (
        <View style={styles.groupFilters}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {groups.map(group => (
              <TouchableOpacity
                key={group}
                style={[
                  styles.groupButton,
                  selectedGroup === group && styles.groupButtonActive
                ]}
                onPress={() => setSelectedGroup(group)}
              >
                <Text style={[
                  styles.groupButtonText,
                  selectedGroup === group && styles.groupButtonTextActive
                ]}>
                  Groupe {group}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );

  return (
    <View>
      <TouchableOpacity
        style={styles.selectorButton}
        onPress={() => setModalVisible(true)}
      >
        <View style={styles.selectorContent}>
          <Ionicons name="football" size={20} color={colors.primary} />
          <Text style={styles.selectorText}>
            {selectedMatch 
              ? formatMatchName(selectedMatch)
              : "Sélectionner un match CAN 2025"
            }
          </Text>
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </View>
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={false}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Matches CAN 2025 - Maroc</Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {renderFilters()}

          <FlatList
            data={getFilteredMatches()}
            keyExtractor={item => item.id}
            renderItem={renderMatchItem}
            contentContainerStyle={styles.matchList}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  selectorButton: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginVertical: 8,
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: colors.textPrimary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  closeButton: {
    padding: 8,
  },
  groupFilters: {
    backgroundColor: colors.surface,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  groupButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  groupButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  groupButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  groupButtonTextActive: {
    color: colors.surface,
    fontWeight: '600',
  },
  matchList: {
    padding: 16,
  },
  matchItem: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  matchNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  matchGroup: {
    fontSize: 12,
    color: colors.textSecondary,
    backgroundColor: colors.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  teamsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  teamFlag: {
    fontSize: 24,
    marginRight: 8,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
    flex: 1,
  },
  versus: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginHorizontal: 16,
  },
  matchDetails: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  matchDate: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 4,
  },
  stadium: {
    fontSize: 14,
    color: colors.textSecondary,
  },

  // Styles spécifiques pour les phases finales
  matchItemFinals: {
    backgroundColor: '#fff8e1', // Fond doré léger pour les phases finales
    borderColor: '#fbbf24',
    borderWidth: 2,
  },
  matchPhase: {
    backgroundColor: '#800000',
    color: 'white',
    fontWeight: '600',
    fontSize: 11,
  },
  teamNameFinals: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Styles pour les filtres de phase
  filterContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  phaseFilters: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  phaseButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  phaseButtonActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  phaseButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  phaseButtonTextActive: {
    color: 'white',
    fontWeight: '600',
  },
});

export default Can2025MatchSelector;