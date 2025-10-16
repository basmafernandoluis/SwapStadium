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

const AddTicketScreenImproved = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { showSuccess, showError } = useGlobalToast();
  
  // Log de debug pour vérifier que le composant se charge
  console.log('🎫 AddTicketScreenImproved: Composant chargé avec API Football');
  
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

  const getFilteredSuggestions = (input: string, suggestions: string[]) => {
    if (!input.trim()) return suggestions.slice(0, 5);
    return suggestions
      .filter(item => item.toLowerCase().includes(input.toLowerCase()))
      .slice(0, 8);
  };

  const selectSuggestion = (field: string, value: string) => {
    updateField(field, value);
    setShowTeamSuggestions(null);
    setShowStadiumSuggestions(false);
    Keyboard.dismiss();
  };

  const canAdvanceToNextStep = () => {
    if (currentStep === 0) {
      return formData.homeTeam && formData.awayTeam && formData.stadium && formData.date;
    } else if (currentStep === 1) {
      return formData.currentSection && formData.currentRow && formData.currentSeat;
    }
    return true;
  };

  const nextStep = () => {
    if (canAdvanceToNextStep() && currentStep < 2) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Suggestions filtrées
  const teamSuggestions = useMemo(() => {
    const input = showTeamSuggestions === 'home' ? formData.homeTeam : formData.awayTeam;
    return getFilteredSuggestions(input, POPULAR_TEAMS);
  }, [formData.homeTeam, formData.awayTeam, showTeamSuggestions]);

  const stadiumSuggestions = useMemo(() => {
    return getFilteredSuggestions(formData.stadium, POPULAR_STADIUMS);
  }, [formData.stadium]);

  // Fonctions pour le sélecteur de date
  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    
    if (date) {
      setSelectedDate(date);
      // Formatter la date au format DD/MM/YYYY
      const formattedDate = date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      updateField('date', formattedDate);
    }
  };

  const openDatePicker = () => {
    setShowDatePicker(true);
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

  const generateDateSuggestions = () => {
    const suggestions = [];
    const today = new Date();
    
    for (let i = 1; i <= 14; i++) {
      const date = new Date(today.getTime() + i * 24 * 60 * 60 * 1000);
      const dayName = date.toLocaleDateString('fr-FR', { weekday: 'short' });
      const dateStr = date.toLocaleDateString('fr-FR');
      suggestions.push(`${dayName} ${dateStr}`);
    }
    return suggestions;
  };

  const handleMatchSelected = (match: FootballMatch) => {
    console.log('🏈 Match sélectionné:', match.homeTeam.name, 'vs', match.awayTeam.name);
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
    
    showSuccess(`✅ Match sélectionné: ${match.homeTeam.shortName || match.homeTeam.name} vs ${match.awayTeam.shortName || match.awayTeam.name}`);
  };

  const resetToManualEntry = () => {
    setUseApiData(false);
    setSelectedMatch(null);
    setFormData({
      ...formData,
      homeTeam: '',
      awayTeam: '',
      stadium: '',
      competition: 'Ligue 1',
      date: '',
      time: '',
    });
    setValidation({
      ...validation,
      homeTeam: false,
      awayTeam: false,
      stadium: false,
      date: false,
    });
  };

  return (
    <View style={styles.container}>
      {/* BANNIÈRE DEBUG - API FOOTBALL */}
      <View style={{ backgroundColor: '#ff6b35', padding: 10, alignItems: 'center' }}>
        <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>
          🚀 NOUVEAU: API FOOTBALL INTÉGRÉE 🏈
        </Text>
      </View>
      
      {/* Indicateur d'étapes */}
      <View style={styles.stepIndicator}>
        {['Match', 'Places', 'Description'].map((step, index) => (
          <View key={index} style={styles.stepContainer}>
            <View style={[
              styles.stepCircle, 
              index <= currentStep ? styles.stepCircleActive : styles.stepCircleInactive
            ]}>
              <Text style={[
                styles.stepNumber,
                index <= currentStep ? styles.stepNumberActive : styles.stepNumberInactive
              ]}>
                {index + 1}
              </Text>
            </View>
            <Text style={[
              styles.stepText,
              index <= currentStep ? styles.stepTextActive : styles.stepTextInactive
            ]}>
              {step}
            </Text>
          </View>
        ))}
      </View>

      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        {/* Étape 1: Informations du match */}
        {currentStep === 0 && (
          <View style={styles.stepContent}>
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
                  Sélectionner depuis l'API
                </Text>
                <Text style={[styles.inputModeSubtext, useApiData && styles.inputModeSubtextActive]}>
                  Données automatiques et précises
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.inputModeButton, !useApiData && styles.inputModeButtonActive]}
                onPress={resetToManualEntry}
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
                  Contrôle total des informations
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

            {/* Sélection de compétition (uniquement en mode manuel) */}
            {!useApiData && (
              <TouchableOpacity 
                style={styles.competitionButton}
                onPress={() => setShowCompetitionModal(true)}
              >
                <Text style={styles.competitionButtonText}>{formData.competition}</Text>
                <Ionicons name="chevron-down" size={20} color="#666" />
              </TouchableOpacity>
            )}
        
            {/* Champs manuels uniquement si mode manuel */}
            {!useApiData && (
              <>
                {/* Équipe domicile avec suggestions */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>🏠 Équipe domicile *</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[styles.input, validation.homeTeam && styles.inputValid]}
                      value={formData.homeTeam}
                      onChangeText={(text) => updateField('homeTeam', text)}
                      onFocus={() => setShowTeamSuggestions('home')}
                      placeholder="Ex: Paris Saint-Germain"
                    />
                    {validation.homeTeam && (
                      <Ionicons name="checkmark-circle" size={20} color="#4CAF50" style={styles.validIcon} />
                    )}
                  </View>
                  
                  {showTeamSuggestions === 'home' && teamSuggestions.length > 0 && (
                    <View style={styles.suggestionsContainer}>
                      {teamSuggestions.map((team, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.suggestionItem}
                          onPress={() => selectSuggestion('homeTeam', team)}
                        >
                          <Text style={styles.suggestionText}>{team}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {/* Équipe extérieure */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>✈️ Équipe extérieure *</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[styles.input, validation.awayTeam && styles.inputValid]}
                      value={formData.awayTeam}
                      onChangeText={(text) => updateField('awayTeam', text)}
                      onFocus={() => setShowTeamSuggestions('away')}
                      placeholder="Ex: Olympique de Marseille"
                    />
                    {validation.awayTeam && (
                      <Ionicons name="checkmark-circle" size={20} color="#4CAF50" style={styles.validIcon} />
                    )}
                  </View>
                  
                  {showTeamSuggestions === 'away' && teamSuggestions.length > 0 && (
                    <View style={styles.suggestionsContainer}>
                      {teamSuggestions.map((team, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.suggestionItem}
                          onPress={() => selectSuggestion('awayTeam', team)}
                        >
                          <Text style={styles.suggestionText}>{team}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {/* Stade */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>🏟️ Stade *</Text>
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[styles.input, validation.stadium && styles.inputValid]}
                      value={formData.stadium}
                      onChangeText={(text) => updateField('stadium', text)}
                      onFocus={() => setShowStadiumSuggestions(true)}
                      placeholder="Ex: Parc des Princes"
                    />
                    {validation.stadium && (
                      <Ionicons name="checkmark-circle" size={20} color="#4CAF50" style={styles.validIcon} />
                    )}
                  </View>
                  
                  {showStadiumSuggestions && stadiumSuggestions.length > 0 && (
                    <View style={styles.suggestionsContainer}>
                      {stadiumSuggestions.map((stadium, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.suggestionItem}
                          onPress={() => selectSuggestion('stadium', stadium)}
                        >
                          <Text style={styles.suggestionText}>{stadium}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {/* Date et heure */}
                <View style={styles.row}>
                  <View style={[styles.inputGroup, { flex: 2, marginRight: 10 }]}>
                    <Text style={styles.label}>📅 Date du match *</Text>
                    <View style={styles.inputContainer}>
                      <TouchableOpacity
                        style={[styles.datePickerButton, validation.date && styles.inputValid]}
                        onPress={openDatePicker}
                      >
                        <Text style={[styles.datePickerText, formData.date ? styles.datePickerTextSelected : styles.datePickerTextPlaceholder]}>
                          {formData.date || "Sélectionner une date"}
                        </Text>
                        <Ionicons name="calendar" size={20} color="#666" />
                      </TouchableOpacity>
                      {validation.date && (
                        <Ionicons name="checkmark-circle" size={20} color="#4CAF50" style={styles.validIcon} />
                      )}
                    </View>
                    
                    {/* Suggestions de dates rapides */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateSuggestions}>
                      {generateDateSuggestions().slice(0, 5).map((dateStr, index) => (
                        <TouchableOpacity
                          key={index}
                          style={styles.dateSuggestion}
                          onPress={() => updateField('date', dateStr.split(' ')[1])}
                        >
                          <Text style={styles.dateSuggestionText}>{dateStr.split(' ')[0]}</Text>
                          <Text style={styles.dateSuggestionDate}>{dateStr.split(' ')[1]}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                  
                  <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                    <Text style={styles.label}>🕐 Heure</Text>
                    <TextInput
                      style={styles.input}
                      value={formData.time}
                      onChangeText={(text) => updateField('time', text)}
                      placeholder="HH:MM"
                    />
                  </View>
                </View>
              </>
            )}

            {/* Bouton suivant */}
            <TouchableOpacity 
              style={[styles.nextButton, !canAdvanceToNextStep() && styles.nextButtonDisabled]}
              onPress={nextStep}
              disabled={!canAdvanceToNextStep()}
            >
              <Text style={[styles.nextButtonText, !canAdvanceToNextStep() && styles.nextButtonTextDisabled]}>
                Suivant: Places 
              </Text>
              <Ionicons name="arrow-forward" size={20} color={canAdvanceToNextStep() ? "white" : "#ccc"} />
            </TouchableOpacity>
          </View>
        )}

        {/* Étape 2: Places */}
        {currentStep === 1 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>🎟️ Informations des places</Text>
            <Text style={styles.stepSubtitle}>Décrivez votre place actuelle et celle que vous souhaitez</Text>

            {/* Place actuelle */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Ma place actuelle</Text>
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 2, marginRight: 8 }]}>
                  <Text style={styles.label}>Section *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.currentSection}
                    onChangeText={(text) => updateField('currentSection', text)}
                    placeholder="Ex: Tribune Paris"
                  />
                </View>
                
                <View style={[styles.inputGroup, { flex: 1, marginHorizontal: 4 }]}>
                  <Text style={styles.label}>Rang *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.currentRow}
                    onChangeText={(text) => updateField('currentRow', text)}
                    placeholder="12"
                  />
                </View>
                
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.label}>Siège *</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.currentSeat}
                    onChangeText={(text) => updateField('currentSeat', text)}
                    placeholder="15"
                  />
                </View>
              </View>
            </View>

            {/* Place souhaitée */}
            <View style={styles.sectionContainer}>
              <Text style={styles.sectionTitle}>Place souhaitée (optionnel)</Text>
              <Text style={styles.sectionSubtitle}>Laissez vide si vous acceptez toute place</Text>
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 2, marginRight: 8 }]}>
                  <Text style={styles.label}>Section</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.wantedSection}
                    onChangeText={(text) => updateField('wantedSection', text)}
                    placeholder="Ex: Tribune Boulogne"
                  />
                </View>
                
                <View style={[styles.inputGroup, { flex: 1, marginHorizontal: 4 }]}>
                  <Text style={styles.label}>Rang</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.wantedRow}
                    onChangeText={(text) => updateField('wantedRow', text)}
                    placeholder="10"
                  />
                </View>
                
                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.label}>Siège</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.wantedSeat}
                    onChangeText={(text) => updateField('wantedSeat', text)}
                    placeholder="20"
                  />
                </View>
              </View>
            </View>

            {/* Navigation */}
            <View style={styles.navigationButtons}>
              <TouchableOpacity style={styles.prevButton} onPress={prevStep}>
                <Ionicons name="arrow-back" size={20} color="#2196F3" />
                <Text style={styles.prevButtonText}>Retour</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.nextButton, !canAdvanceToNextStep() && styles.nextButtonDisabled]}
                onPress={nextStep}
                disabled={!canAdvanceToNextStep()}
              >
                <Text style={[styles.nextButtonText, !canAdvanceToNextStep() && styles.nextButtonTextDisabled]}>
                  Finaliser
                </Text>
                <Ionicons name="arrow-forward" size={20} color={canAdvanceToNextStep() ? "white" : "#ccc"} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Étape 3: Description et publication */}
        {currentStep === 2 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>📝 Description</Text>
            <Text style={styles.stepSubtitle}>Ajoutez des détails pour attirer les échangeurs</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Description de votre offre</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => updateField('description', text)}
                placeholder="Décrivez votre billet, vos préférences d'échange, la vue depuis votre place..."
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
              <Text style={styles.characterCount}>{formData.description.length}/500 caractères</Text>
            </View>

            {/* Récapitulatif */}
            <View style={styles.summaryContainer}>
              <Text style={styles.summaryTitle}>📋 Récapitulatif</Text>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Match:</Text>
                <Text style={styles.summaryValue}>{formData.homeTeam} vs {formData.awayTeam}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Stade:</Text>
                <Text style={styles.summaryValue}>{formData.stadium}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Date:</Text>
                <Text style={styles.summaryValue}>{formData.date} {formData.time}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryLabel}>Ma place:</Text>
                <Text style={styles.summaryValue}>
                  {formData.currentSection}, Rang {formData.currentRow}, Siège {formData.currentSeat}
                </Text>
              </View>
              {formData.wantedSection && (
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>Place souhaitée:</Text>
                  <Text style={styles.summaryValue}>
                    {formData.wantedSection}, Rang {formData.wantedRow}, Siège {formData.wantedSeat}
                  </Text>
                </View>
              )}
            </View>

            {/* Navigation finale */}
            <View style={styles.navigationButtons}>
              <TouchableOpacity style={styles.prevButton} onPress={prevStep}>
                <Ionicons name="arrow-back" size={20} color="#2196F3" />
                <Text style={styles.prevButtonText}>Retour</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.publishButton, loading && styles.publishButtonDisabled]} 
                onPress={handleSave}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <>
                    <Text style={styles.publishButtonText}>Publier</Text>
                    <Ionicons name="send" size={20} color="white" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Modal de sélection de compétition */}
      <Modal
        visible={showCompetitionModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCompetitionModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sélectionner une compétition</Text>
              <TouchableOpacity onPress={() => setShowCompetitionModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={COMPETITIONS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.competitionItem,
                    formData.competition === item && styles.competitionItemSelected
                  ]}
                  onPress={() => {
                    updateField('competition', item);
                    setShowCompetitionModal(false);
                  }}
                >
                  <Text style={[
                    styles.competitionItemText,
                    formData.competition === item && styles.competitionItemTextSelected
                  ]}>
                    {item}
                  </Text>
                  {formData.competition === item && (
                    <Ionicons name="checkmark" size={20} color="white" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Sélecteur de date */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
          minimumDate={new Date()}
          locale="fr-FR"
        />
      )}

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
  
  // Indicateur d'étapes
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  stepContainer: {
    alignItems: 'center',
    marginHorizontal: 20,
  },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepCircleActive: {
    backgroundColor: '#2196F3',
  },
  stepCircleInactive: {
    backgroundColor: '#e0e0e0',
  },
  stepNumber: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  stepNumberActive: {
    color: 'white',
  },
  stepNumberInactive: {
    color: '#999',
  },
  stepText: {
    fontSize: 12,
    fontWeight: '500',
  },
  stepTextActive: {
    color: '#2196F3',
  },
  stepTextInactive: {
    color: '#999',
  },

  // Contenu principal
  form: {
    flex: 1,
  },
  stepContent: {
    padding: 20,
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

  // Champs de formulaire
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  inputContainer: {
    position: 'relative',
  },
  input: {
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: 'white',
    color: '#333',
  },
  inputValid: {
    borderColor: '#4CAF50',
  },
  validIcon: {
    position: 'absolute',
    right: 16,
    top: '50%',
    marginTop: -10,
  },
  textArea: {
    height: 120,
    textAlignVertical: 'top',
  },
  characterCount: {
    textAlign: 'right',
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },

  // Suggestions
  suggestionsContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    marginTop: 4,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  suggestionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  suggestionText: {
    fontSize: 16,
    color: '#333',
  },

  // Sélection de compétition
  competitionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  competitionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },

  // Suggestions de dates
  dateSuggestions: {
    marginTop: 8,
  },
  dateSuggestion: {
    backgroundColor: '#f0f8ff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 60,
  },
  dateSuggestionText: {
    fontSize: 12,
    color: '#2196F3',
    fontWeight: '600',
  },
  dateSuggestionDate: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },

  // Layouts
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  sectionContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },

  // Navigation
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
  },
  nextButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    marginLeft: 8,
  },
  nextButtonDisabled: {
    backgroundColor: '#e0e0e0',
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  nextButtonTextDisabled: {
    color: '#999',
  },
  prevButton: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#2196F3',
    marginRight: 8,
  },
  prevButtonText: {
    color: '#2196F3',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  publishButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    marginLeft: 8,
  },
  publishButtonDisabled: {
    backgroundColor: '#e0e0e0',
  },
  publishButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },

  // Récapitulatif
  summaryContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    width: 100,
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 0,
    width: '90%',
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  competitionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  competitionItemSelected: {
    backgroundColor: '#2196F3',
  },
  competitionItemText: {
    fontSize: 16,
    color: '#333',
  },
  competitionItemTextSelected: {
    color: 'white',
    fontWeight: '600',
  },
  
  // Styles pour le sélecteur de date
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    minHeight: 50,
  },
  datePickerText: {
    fontSize: 16,
    flex: 1,
  },
  datePickerTextSelected: {
    color: '#333',
    fontWeight: '500',
  },
  datePickerTextPlaceholder: {
    color: '#999',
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

export default AddTicketScreenImproved;