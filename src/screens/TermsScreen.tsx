import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from '../hooks/useTranslation';

const TermsScreen = () => {
  const navigation = useNavigation();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="document-text" size={60} color="#2196F3" />
          <Text style={styles.title}>{t('terms.title')}</Text>
          <Text style={styles.lastUpdated}>
            Dernière mise à jour : 17 octobre 2025
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. ACCEPTATION DES CONDITIONS</Text>
          <Text style={styles.text}>
            En utilisant l'application SwapStadium, vous acceptez inconditionnellement 
            et intégralement les présentes Conditions Générales d'Utilisation (CGU). 
            Si vous n'acceptez pas ces conditions, vous devez cesser immédiatement 
            l'utilisation de l'application.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. OBJET ET DESCRIPTION DU SERVICE</Text>
          <Text style={styles.text}>
            SwapStadium est une plateforme numérique gratuite facilitant l'échange 
            de billets de football entre utilisateurs. La plateforme fonctionne 
            exclusivement en mode échange gratuit, sans aucune transaction financière. 
            L'application est fournie "en l'état" sans garantie d'aucune sorte.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. LIMITATION DRASTIQUE DE RESPONSABILITÉ</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>LE DÉVELOPPEUR ET SwapStadium DÉCLINENT TOUTE RESPONSABILITÉ :</Text>
            {'\n\n'}• Concernant l'authenticité, la validité ou la légalité des billets
            {'\n'}• Pour tous dommages directs, indirects, consécutifs ou punitifs
            {'\n'}• En cas de perte financière, vol, fraude ou escroquerie
            {'\n'}• Pour les blessures corporelles lors des rencontres
            {'\n'}• En cas de dysfonctionnement technique ou perte de données
            {'\n'}• Pour l'utilisation malveillante par des tiers
            {'\n'}• En cas d'annulation, report ou modification d'événements
            {'\n'}• Pour tout préjudice moral, commercial ou d'image
            {'\n\n'}<Text style={styles.bold}>LA RESPONSABILITÉ MAXIMALE EST LIMITÉE À 0€.</Text>
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. OBLIGATIONS ET RESPONSABILITÉS DES UTILISATEURS</Text>
          <Text style={styles.text}>
            Les utilisateurs sont SEULS RESPONSABLES de :
            {'\n\n'}• La vérification de l'authenticité des billets
            {'\n'}• Leurs propres décisions d'échange
            {'\n'}• Leur sécurité personnelle lors des rencontres
            {'\n'}• Le respect des lois en vigueur
            {'\n'}• La protection de leurs données personnelles
            {'\n'}• L'exactitude des informations communiquées
            {'\n'}• Les conséquences de leurs échanges
            {'\n\n'}Tout utilisateur accepte d'indemniser et de dégager le développeur 
            de toute réclamation, action ou dommage résultant de son utilisation.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. INTERDICTIONS ABSOLUES</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>IL EST STRICTEMENT INTERDIT :</Text>
            {'\n\n'}• Toute transaction financière (vente, achat, profit)
            {'\n'}• La publication de billets contrefaits ou non-conformes
            {'\n'}• L'utilisation commerciale ou professionnelle
            {'\n'}• Le harcèlement, intimidation ou comportement abusif
            {'\n'}• L'usurpation d'identité ou fausses informations
            {'\n'}• La violation de droits de propriété intellectuelle
            {'\n'}• L'ingénierie inverse ou tentative de piratage
            {'\n'}• L'utilisation de bots, scripts ou outils automatisés
            {'\n\n'}Toute violation entraîne une suspension immédiate et définitive.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6. PROPRIÉTÉ INTELLECTUELLE</Text>
          <Text style={styles.text}>
            Tous les éléments de l'application (code, design, logos, textes) sont 
            la propriété exclusive du développeur et protégés par le droit d'auteur. 
            Toute reproduction, distribution ou utilisation non autorisée est 
            formellement interdite et passible de poursuites judiciaires.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>7. DONNÉES PERSONNELLES ET CONFIDENTIALITÉ</Text>
          <Text style={styles.text}>
            Le traitement des données respecte le RGPD. Les données sont utilisées 
            uniquement pour le fonctionnement de la plateforme. Aucune garantie 
            n'est donnée concernant la sécurité absolue des données. L'utilisateur 
            accepte les risques inhérents au stockage numérique.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>8. DISPONIBILITÉ ET FONCTIONNEMENT</Text>
          <Text style={styles.text}>
            Aucune garantie n'est donnée concernant :
            {'\n'}• La disponibilité continue du service
            {'\n'}• L'absence de bugs ou dysfonctionnements
            {'\n'}• La compatibilité avec tous les appareils
            {'\n'}• La sauvegarde permanente des données
            {'\n\n'}Le service peut être interrompu, modifié ou arrêté à tout moment 
            sans préavis ni compensation.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>9. RÉSILIATION ET SUSPENSION</Text>
          <Text style={styles.text}>
            Le développeur se réserve le droit de :
            {'\n'}• Suspendre ou résilier tout compte sans préavis
            {'\n'}• Supprimer tout contenu inapproprié
            {'\n'}• Modifier ou arrêter le service à tout moment
            {'\n'}• Refuser l'accès à tout utilisateur
            {'\n\n'}Aucune compensation ne sera due en cas de suspension ou résiliation.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>10. FORCE MAJEURE</Text>
          <Text style={styles.text}>
            Le développeur ne peut être tenu responsable de tout manquement résultant 
            de circonstances indépendantes de sa volonté : pannes techniques, 
            cyberattaques, catastrophes naturelles, décisions gouvernementales, 
            cas de force majeure, etc.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>11. DROIT APPLICABLE ET JURIDICTION</Text>
          <Text style={styles.text}>
            Les présentes CGU sont régies par le droit français. Tout litige sera 
            soumis à la compétence exclusive des tribunaux français. En cas de 
            nullité d'une clause, les autres restent applicables.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>12. MODIFICATION DES CONDITIONS</Text>
          <Text style={styles.text}>
            Ces conditions peuvent être modifiées à tout moment par le développeur. 
            La poursuite de l'utilisation après modification vaut acceptation des 
            nouvelles conditions. Il appartient à l'utilisateur de consulter 
            régulièrement les CGU.
          </Text>
        </View>

        <View style={styles.warningBox}>
          <Ionicons name="warning" size={24} color="#FF5722" />
          <View style={styles.warningContent}>
            <Text style={styles.warningTitle}>⚠️ AVERTISSEMENT LÉGAL IMPORTANT</Text>
            <Text style={styles.warningText}>
              VOUS UTILISEZ CETTE APPLICATION À VOS PROPRES RISQUES. 
              Le développeur ne peut être tenu responsable d'aucun dommage. 
              Vérifiez TOUJOURS l'authenticité des billets et rencontrez-vous 
              dans des lieux publics sécurisés.
              {'\n\n'}EN ACCEPTANT CES CONDITIONS, VOUS RENONCEZ À TOUT RECOURS 
              CONTRE LE DÉVELOPPEUR.
            </Text>
          </View>
        </View>

        <View style={styles.contact}>
          <Text style={styles.contactTitle}>Contact Légal</Text>
          <Text style={styles.contactText}>
            Pour toute question juridique uniquement : legal@swapstadium.com
          </Text>
          <Text style={styles.disclaimerText}>
            Aucun support technique garanti - Service fourni "en l'état"
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
  },
  header: {
    backgroundColor: 'white',
    padding: 30,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 15,
    marginBottom: 10,
  },
  lastUpdated: {
    fontSize: 14,
    color: '#666',
  },
  section: {
    backgroundColor: 'white',
    margin: 15,
    padding: 20,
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  text: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  bold: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
    fontWeight: 'bold',
  },
  warningBox: {
    flexDirection: 'row',
    backgroundColor: '#FFEBEE',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#FF5722',
    borderWidth: 1,
    borderColor: '#FF5722',
  },
  warningContent: {
    flex: 1,
    marginLeft: 15,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#D32F2F',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 13,
    color: '#D32F2F',
    lineHeight: 20,
    fontWeight: '600',
  },
  contact: {
    backgroundColor: 'white',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  contactText: {
    fontSize: 14,
    color: '#2196F3',
  },
  disclaimerText: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 8,
    textAlign: 'center',
  },
  footer: {
    backgroundColor: 'white',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  backButton: {
    backgroundColor: '#2196F3',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default TermsScreen;
