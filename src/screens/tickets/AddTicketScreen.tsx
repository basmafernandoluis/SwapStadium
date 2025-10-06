import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
  ActivityIndicator,
  Modal,
  FlatList,
  Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../../hooks/useTranslation';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../hooks/useAuth';
import { useGlobalToast } from '../../contexts/ToastContext';
import { TicketService } from '../../services/ticketService';
import type { CreateTicketData } from '../../services/ticketService';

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
  const [showDatePicker, setShowDatePicker] = useState(false);
  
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

  const formatDateForDisplay = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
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

    // Validation spéciale pour les échanges
    if (formData.category === 'exchange' && (!formData.wantedSection || !formData.wantedRow || !formData.wantedSeat)) {
      showError('❌ Pour un échange, veuillez renseigner la place souhaitée (section, rangée, siège)');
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
          competition: 'Ligue 1'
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

      <ScrollView style={styles.form}>
        {/* Étape 1: Informations du match */}
        {currentStep === 0 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>📋 Informations du match</Text>
            <Text style={styles.stepSubtitle}>Renseignez les détails de votre match</Text>

            {/* Sélection de compétition */}
            <TouchableOpacity 
              style={styles.competitionButton}
              onPress={() => setShowCompetitionModal(true)}
            >
              <Text style={styles.competitionButtonText}>{formData.competition}</Text>
              <Ionicons name="chevron-down" size={20} color="#666" />
            </TouchableOpacity>
        
            {/* Équipe domicile avec suggestions */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Équipe domicile *</Text>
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

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Équipe visiteur *</Text>
          <TextInput
            style={styles.input}
            value={formData.awayTeam}
            onChangeText={(text) => setFormData({ ...formData, awayTeam: text })}
            placeholder="Ex: Olympique de Marseille"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Stade *</Text>
          <TextInput
            style={styles.input}
            value={formData.stadium}
            onChangeText={(text) => setFormData({ ...formData, stadium: text })}
            placeholder="Ex: Parc des Princes"
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.label}>Date *</Text>
            <TextInput
              style={styles.input}
              value={formData.date}
              onChangeText={(text) => setFormData({ ...formData, date: text })}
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
        
          <>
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
          </>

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

        {/* Type d'annonce masqué: l'application est dédiée à l'échange */}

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

  {/* Avertissement de modération supprimé */}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  form: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    marginTop: 20,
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
  categoryContainer: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 20,
  },
  categoryOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    backgroundColor: 'white',
  },
  selectedCategory: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  categoryText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  selectedCategoryText: {
    color: 'white',
  },
  saveButton: {
    backgroundColor: '#2196F3',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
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
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
  },
  warningText: {
    flex: 1,
    marginLeft: 10,
    color: '#E65100',
    fontSize: 12,
  },
});

export default AddTicketScreen;

// Version améliorée disponible dans AddTicketScreenImproved.tsx
// Pour l'activer, remplacer l'import dans la navigation
