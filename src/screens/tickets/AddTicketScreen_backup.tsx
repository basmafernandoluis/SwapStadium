import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  Keyboard,
  Platform
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../../hooks/useTranslation';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../hooks/useAuth';
import { useGlobalToast } from '../../contexts/ToastContext';
import { TicketService } from '../../services/ticketService';
import type { CreateTicketData } from '../../services/ticketService';
import CompetitionMatchSelector from '../../components/CompetitionMatchSelector';
import FootballApiService, { FootballMatch } from '../../services/footballApiService';

// Données de suggestions pour améliorer l'UX
const POPULAR_TEAMS = [
  'Paris Saint-Germain', 'PSG', 'Olympique de Marseille', 'OM', 'Olympique Lyonnais', 'OL',
  'AS Monaco', 'LOSC Lille', 'OGC Nice', 'Stade Rennais', 'RC Strasbourg',
  'Montpellier HSC', 'FC Nantes', 'Stade Brestois', 'RC Lens', 'FC Metz',
  'Real Madrid', 'FC Barcelona', 'Manchester City', 'Liverpool FC', 'Bayern Munich',
  'Juventus', 'AC Milan', 'Inter Milan', 'Atletico Madrid', 'Chelsea FC'
];

const POPULAR_STADIUMS = [
  'Parc des Princes', 'Stade Vélodrome', 'Groupama Stadium', 'Stade Louis II',
  'Stade Pierre-Mauroy', 'Allianz Riviera', 'Roazhon Park', 'Stade de la Meinau',
  'Stade de la Mosson', 'Stade de la Beaujoire', 'Stade Francis-Le Blé',
  'Stade Bollaert-Delelis', 'Stade de France', 'Camp Nou', 'Santiago Bernabéu',
  'Old Trafford', 'Anfield', 'Allianz Arena', 'San Siro', 'Wanda Metropolitano'
];

const COMPETITIONS = [
  'Ligue 1', 'Ligue 2', 'Coupe de France', 'Ligue des Champions',
  'Ligue Europa', 'Liga', 'Premier League', 'Serie A', 'Bundesliga'
];

const AddTicketScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { showSuccess, showError } = useGlobalToast();
  
  // Log de debug pour vérifier que le composant se charge
  console.log('🎫 AddTicketScreen: Composant chargé avec API Football');
  
  // Redirection si non connecté
  React.useEffect(() => {
    if (!user) {
      Alert.alert(
        'Connexion requise',
        'Vous devez être connecté pour publier un billet.',
        [
          { text: 'Annuler', onPress: () => navigation.goBack() },
          { text: 'Se connecter', onPress: () => navigation.navigate('Login' as never) }
        ]
      );
    }
  }, [user, navigation]);

  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0); // Étapes: 0=Match, 1=Places, 2=Description
  
  // États pour les suggestions
  const [showTeamSuggestions, setShowTeamSuggestions] = useState<'home' | 'away' | null>(null);
  const [showStadiumSuggestions, setShowStadiumSuggestions] = useState(false);
  const [showCompetitionModal, setShowCompetitionModal] = useState(false);
  const [showMatchSelector, setShowMatchSelector] = useState(false);
  const [useApiData, setUseApiData] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<FootballMatch | null>(null);
  
  const [formData, setFormData] = useState({
    homeTeam: '',
    awayTeam: '',
    stadium: '',
    competition: 'Ligue 1',
    date: '',
    time: '',
    currentSection: '',
    currentRow: '',
    currentSeat: '',
    description: '',
    category: 'exchange' as 'exchange' | 'giveaway',
    wantedSection: '',
    wantedRow: '',
    wantedSeat: '',
    price: '',
  });

  // États de validation en temps réel
  const [validation, setValidation] = useState({
    homeTeam: false,
    awayTeam: false,
    stadium: false,
    date: false,
    currentSeat: false
  });

  // États pour le sélecteur de date
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const handleMatchSelected = (match: FootballMatch) => {
    console.log('Match sélectionné:', `${match.homeTeam.name} vs ${match.awayTeam.name} from ${match.competition.name}`);
    
    const { date, time } = FootballApiService.formatMatchDate(match.utcDate);
    
    setFormData({
      ...formData,
      homeTeam: match.homeTeam.name,
      awayTeam: match.awayTeam.name,
      stadium: match.venue || match.homeTeam.venue || '',
      competition: match.competition.name,
      date: date,
      time: time,
    });
    
    setSelectedMatch(match);
    setUseApiData(true);
    
    // Valider automatiquement les champs remplis
    setValidation({
      ...validation,
      homeTeam: true,
      awayTeam: true,
      stadium: true,
      date: true,
    });
    
    setShowMatchSelector(false);
    showSuccess(`✅ Match sélectionné: ${match.homeTeam.shortName || match.homeTeam.name} vs ${match.awayTeam.shortName || match.awayTeam.name}`);
  };

  // Fonctions utilitaires pour l'UX améliorée
  const updateField = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    
    // Validation en temps réel
    if (field === 'homeTeam' || field === 'awayTeam') {
      setValidation(prev => ({ ...prev, [field]: value.trim().length >= 2 }));
    } else if (field === 'stadium') {
      setValidation(prev => ({ ...prev, stadium: value.trim().length >= 3 }));
    } else if (field === 'date') {
      const isValidDate = /^\d{2}\/\d{2}\/\d{4}$/.test(value) || value.includes('-');
      setValidation(prev => ({ ...prev, date: isValidDate }));
    }
  };

  const handleSave = async () => {
    // Validation des champs obligatoires
    if (!formData.homeTeam || !formData.awayTeam || !formData.stadium || !formData.date) {
      showError('❌ Veuillez remplir tous les champs obligatoires (équipes, stade, date)');
      return;
    }

    // Validation des places actuelles
    if (!formData.currentSection || !formData.currentRow || !formData.currentSeat) {
      showError('❌ Veuillez renseigner votre place actuelle (section, rangée, siège)');
      return;
    }

    // Validation de la date
    const matchDate = new Date(formData.date.split('/').reverse().join('-'));
    if (isNaN(matchDate.getTime()) || matchDate < new Date()) {
      showError('❌ Veuillez entrer une date valide dans le futur');
      return;
    }

    if (!user) {
      showError('❌ Vous devez être connecté pour publier un billet');
      return;
    }

    try {
      setLoading(true);

      // Construire l'objet conforme au service
      const ticketData: CreateTicketData = {
        title: `${formData.homeTeam} vs ${formData.awayTeam}`,
        match: {
          homeTeam: formData.homeTeam.trim(),
          awayTeam: formData.awayTeam.trim(),
          stadium: formData.stadium.trim(),
          date: matchDate,
          competition: formData.competition
        },
        currentSeat: {
          section: formData.currentSection.trim(),
          row: formData.currentRow.trim(),
          number: parseInt(formData.currentSeat.trim(), 10)
        },
        description: formData.description.trim(),
        category: 'exchange',
        images: [],
        preferences: [],
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      };

      // Ajouter desiredSeat seulement pour les échanges
      if (formData.category === 'exchange' && formData.wantedSection) {
        (ticketData as any).desiredSeat = {
          section: formData.wantedSection.trim(),
          row: formData.wantedRow.trim(),
          number: parseInt(formData.wantedSeat.trim(), 10)
        };
      }

      console.log('🎫 Données du billet à créer:', ticketData);

      const createRes = await TicketService.createTicket(ticketData);
      
      showSuccess(`🎉 Billet publié avec succès !\n\nVotre annonce "${formData.homeTeam} vs ${formData.awayTeam}" est maintenant visible.`);
      
      // Réinitialiser le formulaire
      setFormData({
        homeTeam: '',
        awayTeam: '',
        stadium: '',
        competition: 'Ligue 1',
        date: '',
        time: '',
        currentSection: '',
        currentRow: '',
        currentSeat: '',
        description: '',
        category: 'exchange',
        wantedSection: '',
        wantedRow: '',
        wantedSeat: '',
        price: '',
      });
      setCurrentStep(0);
      
      // Retourner à l'écran précédent après un délai
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
      
    } catch (error: any) {
      console.error('Erreur lors de la création du billet:', error);
      showError(`❌ Erreur lors de la publication: ${error.message || 'Veuillez réessayer'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* BANNIÈRE DEBUG - API FOOTBALL */}
      <View style={styles.headerBanner}>
        <Text style={styles.bannerText}>
          🚀 NOUVEAU: API FOOTBALL INTÉGRÉE 🏈
        </Text>
      </View>
      
      <ScrollView 
        style={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        <Text style={styles.stepTitle}>🚀 API FOOTBALL INTÉGRÉ ⚽</Text>
        <Text style={styles.stepSubtitle}>Choisissez votre mode de saisie</Text>

        {/* Mode de saisie */}
        <View style={styles.inputModeContainer}>
          <TouchableOpacity
            style={[styles.inputModeButton, useApiData && styles.inputModeButtonActive]}
            onPress={() => setShowMatchSelector(true)}
          >
            <Ionicons 
              name="search" 
              size={24} 
              color={useApiData ? "white" : "#2196F3"} 
            />
            <Text style={[styles.inputModeText, useApiData && styles.inputModeTextActive]}>
              API Football
            </Text>
            <Text style={[styles.inputModeSubtext, useApiData && styles.inputModeSubtextActive]}>
              Données automatiques
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.inputModeButton, !useApiData && styles.inputModeButtonActive]}
            onPress={() => setUseApiData(false)}
          >
            <Ionicons 
              name="create" 
              size={24} 
              color={!useApiData ? "white" : "#2196F3"} 
            />
            <Text style={[styles.inputModeText, !useApiData && styles.inputModeTextActive]}>
              Saisie manuelle
            </Text>
            <Text style={[styles.inputModeSubtext, !useApiData && styles.inputModeSubtextActive]}>
              Contrôle total
            </Text>
          </TouchableOpacity>
        </View>

        {/* Affichage du match sélectionné */}
        {useApiData && selectedMatch && (
          <View style={styles.selectedMatchContainer}>
            <View style={styles.selectedMatchHeader}>
              <Text style={styles.selectedMatchTitle}>Match sélectionné</Text>
              <TouchableOpacity onPress={() => setShowMatchSelector(true)}>
                <Ionicons name="pencil" size={20} color="#2196F3" />
              </TouchableOpacity>
            </View>
            <View style={styles.selectedMatchInfo}>
              <Text style={styles.selectedMatchTeams}>
                {selectedMatch.homeTeam.shortName || selectedMatch.homeTeam.name} vs {selectedMatch.awayTeam.shortName || selectedMatch.awayTeam.name}
              </Text>
              <Text style={styles.selectedMatchDetails}>
                {selectedMatch.competition.name} • {formData.date} {formData.time}
              </Text>
              <Text style={styles.selectedMatchVenue}>
                📍 {selectedMatch.venue || selectedMatch.homeTeam.venue}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>🎟️ Ma place actuelle</Text>
          
          <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>Section *</Text>
            <TextInput
              style={styles.input}
              value={formData.currentSection}
              onChangeText={(text) => setFormData({ ...formData, currentSection: text })}
              placeholder="Ex: Tribune Paris"
            />
          </View>
          
          <View style={[styles.inputGroup, { flex: 1, marginHorizontal: 5 }]}>
            <Text style={styles.label}>Rangée</Text>
            <TextInput
              style={styles.input}
              value={formData.currentRow}
              onChangeText={(text) => setFormData({ ...formData, currentRow: text })}
              placeholder="Ex: 12"
            />
          </View>
          
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
            <Text style={styles.label}>Siège</Text>
            <TextInput
              style={styles.input}
              value={formData.currentSeat}
              onChangeText={(text) => setFormData({ ...formData, currentSeat: text })}
              placeholder="Ex: 15"
            />
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>💫 Place souhaitée (optionnel)</Text>
          <Text style={styles.sectionSubtitle}>Laissez vide si vous acceptez n'importe quelle place</Text>
          
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
              <Text style={styles.label}>Section souhaitée</Text>
              <TextInput
                style={styles.input}
                value={formData.wantedSection}
                onChangeText={(text) => setFormData({ ...formData, wantedSection: text })}
                placeholder="Ex: Tribune Boulogne"
              />
            </View>
            
            <View style={[styles.inputGroup, { flex: 1, marginHorizontal: 5 }]}>
              <Text style={styles.label}>Rangée</Text>
              <TextInput
                style={styles.input}
                value={formData.wantedRow}
                onChangeText={(text) => setFormData({ ...formData, wantedRow: text })}
                placeholder="Ex: 10"
              />
            </View>
            
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
              <Text style={styles.label}>Siège</Text>
              <TextInput
                style={styles.input}
                value={formData.wantedSeat}
                onChangeText={(text) => setFormData({ ...formData, wantedSeat: text })}
                placeholder="Ex: 20"
              />
            </View>
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color="#4CAF50" />
            <Text style={styles.infoText}>
              💡 Astuce: Laissez les champs vides si vous acceptez n'importe quelle place en échange
            </Text>
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>📝 Description</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Décrivez votre offre d'échange</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.description}
              onChangeText={(text) => setFormData({ ...formData, description: text })}
              placeholder="Décrivez votre billet, la vue depuis votre place, vos préférences..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>

      </ScrollView>

      {/* Bouton fixe en bas */}
      <View style={styles.fixedButtonContainer}>
        <TouchableOpacity 
          style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <>
              <Ionicons name="send" size={20} color="white" style={styles.buttonIcon} />
              <Text style={styles.saveButtonText}>Publier le billet</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Sélecteur de compétitions et matchs */}
      <CompetitionMatchSelector
        visible={showMatchSelector}
        onClose={() => setShowMatchSelector(false)}
        onMatchSelected={handleMatchSelected}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  headerBanner: {
    backgroundColor: '#ff6b35',
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bannerText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  scrollContent: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  fixedButtonContainer: {
    padding: 20,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  form: {
    padding: 20,
  },
  stepTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    marginTop: 30,
    paddingLeft: 4,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  sectionContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
    elevation: 0,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  buttonIcon: {
    marginRight: 4,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    color: '#2E7D32',
    fontSize: 14,
    lineHeight: 20,
  },
  
  // Styles pour le mode de saisie
  inputModeContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  inputModeButton: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  inputModeButtonActive: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  inputModeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2196F3',
    marginTop: 8,
    textAlign: 'center',
  },
  inputModeTextActive: {
    color: 'white',
  },
  inputModeSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  inputModeSubtextActive: {
    color: '#b3d9ff',
  },

  // Styles pour le match sélectionné
  selectedMatchContainer: {
    backgroundColor: '#e8f5e8',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  selectedMatchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  selectedMatchTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2e7d32',
  },
  selectedMatchInfo: {
    gap: 4,
  },
  selectedMatchTeams: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1b5e20',
  },
  selectedMatchDetails: {
    fontSize: 14,
    color: '#388e3c',
    fontWeight: '500',
  },
  selectedMatchVenue: {
    fontSize: 14,
    color: '#4caf50',
  },
});

export default AddTicketScreen;