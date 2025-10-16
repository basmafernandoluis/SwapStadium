import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import Can2025MatchSelector from '../../components/Can2025MatchSelector';
import FootballApiService, { FootballMatch } from '../../services/footballApiService';
import { Can2025Match } from '../../data/can2025Data';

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



  // Référence pour le ScrollView
  const scrollViewRef = React.useRef<ScrollView>(null);
  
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
  const [useCan2025, setUseCan2025] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<FootballMatch | null>(null);
  const [selectedCan2025Match, setSelectedCan2025Match] = useState<Can2025Match | null>(null);
  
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

  // Fonction de validation en temps réel
  const validateField = useCallback((field: string, value: string) => {
    if (field === 'homeTeam' || field === 'awayTeam') {
      setValidation(prev => ({ ...prev, [field]: value.trim().length >= 2 }));
    } else if (field === 'stadium') {
      setValidation(prev => ({ ...prev, stadium: value.trim().length >= 3 }));
    } else if (field === 'date') {
      const isValidDate = /^\d{2}\/\d{2}\/\d{4}$/.test(value) || value.includes('-');
      setValidation(prev => ({ ...prev, date: isValidDate }));
    }
  }, []);

  const handleMatchSelected = useCallback((match: FootballMatch) => {
    const { date, time } = FootballApiService.formatMatchDate(match.utcDate);
    const stadium = match.venue || match.homeTeam?.venue || `Stade de ${match.homeTeam.name}`;
    
    setFormData(prev => ({
      ...prev,
      homeTeam: match.homeTeam.name,
      awayTeam: match.awayTeam.name,
      stadium: stadium,
      competition: match.competition.name,
      date: date,
      time: time,
    }));
    
    setSelectedMatch(match);
    setUseApiData(true);
    
    // Valider automatiquement les champs remplis
    setValidation(prev => ({
      ...prev,
      homeTeam: true,
      awayTeam: true,
      stadium: true,
      date: true,
    }));
    
    setShowMatchSelector(false);
    showSuccess(`✅ Match sélectionné: ${match.homeTeam.shortName || match.homeTeam.name} vs ${match.awayTeam.shortName || match.awayTeam.name}`);
    
    // Faire défiler vers le bas pour montrer les prochaines étapes
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 500);
  }, [showSuccess]);

  // Handler pour la sélection de match CAN 2025
  const handleCan2025MatchSelect = useCallback((matchData: {
    homeTeam: string;
    awayTeam: string;
    stadium: string;
    competition: string;
    date: string;
    time: string;
    city: string;
  }) => {
    // Convertir la date ISO en format DD/MM/YYYY
    const date = new Date(matchData.date);
    const formattedDate = date.toLocaleDateString('fr-FR');
    
    setFormData(prev => ({
      ...prev,
      homeTeam: matchData.homeTeam,
      awayTeam: matchData.awayTeam,
      stadium: matchData.stadium,
      competition: matchData.competition,
      date: formattedDate,
      time: matchData.time,
    }));
    
    setUseCan2025(true);
    
    // Valider automatiquement les champs remplis
    setValidation(prev => ({
      ...prev,
      homeTeam: true,
      awayTeam: true,
      stadium: true,
      date: true,
    }));
    
    showSuccess(`🏆 Match CAN 2025 sélectionné: ${matchData.homeTeam} vs ${matchData.awayTeam}`);
    
    // Faire défiler vers le bas pour montrer les prochaines étapes
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 500);
  }, [showSuccess]);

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

  const handleSave = useCallback(async () => {
    // Validation des champs obligatoires avec détails
    const missingFields = [];
    if (!formData.homeTeam?.trim()) missingFields.push('Équipe domicile');
    if (!formData.awayTeam?.trim()) missingFields.push('Équipe extérieur');  
    if (!formData.stadium?.trim()) missingFields.push('Stade');
    if (!formData.date?.trim()) missingFields.push('Date');
    
    if (missingFields.length > 0) {
      showError(`❌ Champs manquants: ${missingFields.join(', ')}`);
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
  }, [formData, user, showError, showSuccess, navigation]);

  return (
    <View style={styles.container}>
      {/* Contenu défilable */}
      <ScrollView 
        ref={scrollViewRef}
        style={styles.scrollContent} 
        contentContainerStyle={styles.form}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.stepTitle}>Publier un billet</Text>
        
        {/* Sélection de match prioritaire */}
        {!useApiData && !useCan2025 && !selectedMatch ? (
          <View style={styles.matchSelectionSection}>
            <Text style={styles.stepSubtitle}>Trouvez votre match</Text>
            
            {/* Bouton prioritaire CAN 2025 */}
            <TouchableOpacity
              style={[styles.compactMatchButton, { backgroundColor: '#800000' }]}
              onPress={() => setUseCan2025(true)}
            >
              <Text style={[styles.compactButtonText, { fontSize: 18 }]}>🏆</Text>
              <Text style={styles.compactButtonText}>CAN 2025 - Maroc</Text>
              <Ionicons name="chevron-forward" size={20} color="white" />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.compactMatchButton}
              onPress={() => setShowMatchSelector(true)}
            >
              <Ionicons name="football" size={24} color="white" />
              <Text style={styles.compactButtonText}>Autres matchs officiels</Text>
              <Ionicons name="chevron-forward" size={20} color="white" />
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>Votre match n'est pas listé ?</Text>
              <View style={styles.divider} />
            </View>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setUseApiData(false)}
            >
              <Ionicons name="create-outline" size={20} color="#666" />
              <Text style={styles.secondaryButtonText}>Saisir manuellement les informations</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Affichage du match sélectionné */}
        {useApiData && selectedMatch && (
          <View style={styles.selectedMatchContainer}>
            <View style={styles.selectedMatchHeader}>
              <Text style={styles.selectedMatchTitle}>✅ Match sélectionné</Text>
              <TouchableOpacity 
                onPress={() => setShowMatchSelector(true)}
                style={styles.changeMatchButton}
              >
                <Text style={styles.changeMatchText}>Changer</Text>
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
            
            <TouchableOpacity 
              style={styles.switchToManualButton}
              onPress={() => {
                setUseApiData(false);
                setSelectedMatch(null);
              }}
            >
              <Ionicons name="create-outline" size={16} color="#666" />
              <Text style={styles.switchToManualText}>Préférer la saisie manuelle</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Section CAN 2025 */}
        {useCan2025 && (
          <View style={styles.can2025Section}>
            <View style={styles.can2025Header}>
              <Text style={styles.can2025Title}>🏆 CAN 2025 - Maroc</Text>
              <TouchableOpacity 
                onPress={() => setUseCan2025(false)}
                style={styles.backButton}
              >
                <Text style={styles.backButtonText}>Retour</Text>
              </TouchableOpacity>
            </View>
            
            <Can2025MatchSelector 
              onMatchSelect={handleCan2025MatchSelect}
              selectedMatch={selectedCan2025Match}
            />
            
            {formData.homeTeam && formData.awayTeam && (
              <View style={styles.selectedMatchContainer}>
                <Text style={styles.selectedMatchTitle}>✅ Match CAN 2025 sélectionné</Text>
                <Text style={styles.selectedMatchTeams}>
                  {formData.homeTeam} vs {formData.awayTeam}
                </Text>
                <Text style={styles.selectedMatchDetails}>
                  {formData.competition} • {formData.date} {formData.time}
                </Text>
                <Text style={styles.selectedMatchVenue}>
                  📍 {formData.stadium}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Formulaire de saisie manuelle */}
        {!useApiData && !useCan2025 && (
          <View style={styles.manualInputSection}>
            <Text style={styles.sectionTitle}>Informations du match</Text>
            
            {/* Équipes */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                <Text style={styles.label}>Équipe domicile *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.homeTeam}
                  onChangeText={(text) => {
                    setFormData({ ...formData, homeTeam: text });
                    validateField('homeTeam', text);
                  }}
                  placeholder="Ex: Paris Saint-Germain"
                />
              </View>
              
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                <Text style={styles.label}>Équipe extérieur *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.awayTeam}
                  onChangeText={(text) => {
                    setFormData({ ...formData, awayTeam: text });
                    validateField('awayTeam', text);
                  }}
                  placeholder="Ex: Olympique de Marseille"
                />
              </View>
            </View>

            {/* Stade */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Stade *</Text>
              <TextInput
                style={styles.input}
                value={formData.stadium}
                onChangeText={(text) => {
                  setFormData({ ...formData, stadium: text });
                  validateField('stadium', text);
                }}
                placeholder="Ex: Parc des Princes, Stade Vélodrome..."
              />
            </View>

            {/* Compétition */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Compétition</Text>
              <TextInput
                style={styles.input}
                value={formData.competition}
                onChangeText={(text) => setFormData({ ...formData, competition: text })}
                placeholder="Ex: Ligue 1, Champions League..."
              />
            </View>

            {/* Date et Heure */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                <Text style={styles.label}>Date *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.date}
                  onChangeText={(text) => {
                    setFormData({ ...formData, date: text });
                    validateField('date', text);
                  }}
                  placeholder="JJ/MM/AAAA"
                />
              </View>
              
              <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                <Text style={styles.label}>Heure</Text>
                <TextInput
                  style={styles.input}
                  value={formData.time}
                  onChangeText={(text) => setFormData({ ...formData, time: text })}
                  placeholder="HH:MM"
                />
              </View>
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>Place actuelle</Text>
        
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

        <Text style={styles.sectionTitle}>Place souhaitée (pour échange)</Text>
        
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
          <Ionicons name="information-circle" size={20} color="#2196F3" />
          <Text style={styles.infoText}>
            Laissez vide si vous acceptez n'importe quelle place en échange
          </Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.description}
            onChangeText={(text) => setFormData({ ...formData, description: text })}
            placeholder="Décrivez votre billet et vos préférences d'échange..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

      </ScrollView>

      {/* Bouton fixe en bas */}
      <View style={styles.fixedBottomContainer}>
        <TouchableOpacity 
          style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text style={styles.saveButtonText}>Publier le billet</Text>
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
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flex: 1,
  },
  form: {
    padding: 20,
    paddingBottom: 100, // Espace pour le bouton fixe
  },
  fixedBottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#f5f5f5',
    padding: 20,
    paddingBottom: 30,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  stepTitle: {
    fontSize: 24,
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
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    marginTop: 20,
  },
  manualInputSection: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  inputGroup: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  textArea: {
    height: 80,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 25,
    paddingVertical: 18,
    paddingHorizontal: 30,
    alignItems: 'center',
    marginTop: 0,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  infoText: {
    flex: 1,
    marginLeft: 8,
    color: '#1976D2',
    fontSize: 12,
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
  inputModeIconContainer: {
    position: 'relative',
    marginBottom: 8,
    alignItems: 'center',
  },
  apiLabel: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 28,
  },
  apiLabelText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  matchSelectionSection: {
    marginBottom: 24,
  },
  compactMatchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B5E20',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 2,
    borderColor: '#4CAF50',
    gap: 8,
  },
  compactButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  footballIconContainer: {
    marginRight: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footballField: {
    width: 64,
    height: 64,
    backgroundColor: '#2E7D32',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 3,
    borderColor: '#66BB6A',
    shadowColor: '#1B5E20',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  fieldLines: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  fieldLine: {
    width: '80%',
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 1,
  },
  centerCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  arrowContainer: {
    padding: 4,
  },
  primaryButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWithBadge: {
    position: 'relative',
    marginRight: 16,
  },
  apiBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FFF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 24,
  },
  apiBadgeText: {
    color: '#4CAF50',
    fontSize: 9,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  primaryButtonTextContainer: {
    flex: 1,
  },
  primaryButtonTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  primaryButtonSubtitle: {
    color: '#C8E6C9',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 18,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    paddingHorizontal: 16,
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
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
  changeMatchButton: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  changeMatchText: {
    color: '#2196F3',
    fontSize: 12,
    fontWeight: '600',
  },
  switchToManualButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  switchToManualText: {
    color: '#666',
    fontSize: 12,
    marginLeft: 6,
    fontStyle: 'italic',
  },

  // Styles pour la section CAN 2025
  can2025Section: {
    marginBottom: 20,
  },
  can2025Header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: '#800000',
    padding: 16,
    borderRadius: 12,
  },
  can2025Title: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
  },
  backButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  backButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
});

export default AddTicketScreen;