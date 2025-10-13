import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import CompetitionMatchSelector from '../components/CompetitionMatchSelector';
import { FootballMatch } from '../services/footballApiService';

const FootballApiTestScreen = () => {
  const [showSelector, setShowSelector] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<FootballMatch | null>(null);

  const handleMatchSelected = (match: FootballMatch) => {
    setSelectedMatch(match);
    console.log('Match sélectionné:', match);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>🏈 Test API Football</Text>
      
      <TouchableOpacity
        style={styles.button}
        onPress={() => setShowSelector(true)}
      >
        <Text style={styles.buttonText}>🔍 Ouvrir Sélecteur de Matchs</Text>
      </TouchableOpacity>

      {selectedMatch && (
        <View style={styles.selectedMatchContainer}>
          <Text style={styles.selectedTitle}>✅ Match Sélectionné:</Text>
          <Text style={styles.matchInfo}>
            {selectedMatch.homeTeam.name} vs {selectedMatch.awayTeam.name}
          </Text>
          <Text style={styles.matchDetails}>
            📅 {new Date(selectedMatch.utcDate).toLocaleDateString('fr-FR')}
          </Text>
          <Text style={styles.matchDetails}>
            🏟️ {selectedMatch.venue || 'Stade non spécifié'}
          </Text>
          <Text style={styles.matchDetails}>
            🏆 {selectedMatch.competition.name}
          </Text>
        </View>
      )}

      <View style={styles.instructions}>
        <Text style={styles.instructionsTitle}>Instructions:</Text>
        <Text style={styles.instructionText}>
          1. Cliquez sur "Ouvrir Sélecteur de Matchs"
        </Text>
        <Text style={styles.instructionText}>
          2. Choisissez une compétition
        </Text>
        <Text style={styles.instructionText}>
          3. Sélectionnez un match
        </Text>
        <Text style={styles.instructionText}>
          4. Les détails s'afficheront ici
        </Text>
      </View>

      <CompetitionMatchSelector
        visible={showSelector}
        onClose={() => setShowSelector(false)}
        onMatchSelected={handleMatchSelected}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#333',
  },
  button: {
    backgroundColor: '#2196F3',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  selectedMatchContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#4CAF50',
  },
  matchInfo: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  matchDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  instructions: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
});

export default FootballApiTestScreen;