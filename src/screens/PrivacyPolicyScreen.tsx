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

const PrivacyPolicyScreen = () => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="shield-checkmark" size={60} color="#2196F3" />
          <Text style={styles.title}>Politique de Confidentialité</Text>
          <Text style={styles.lastUpdated}>
            Dernière mise à jour : 17 octobre 2025
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. RESPONSABLE DU TRAITEMENT</Text>
          <Text style={styles.text}>
            Le développeur de SwapStadium agit en tant que responsable du traitement 
            des données personnelles. Les données sont traitées dans le cadre de 
            l'exploitation de la plateforme d'échange de billets.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. DONNÉES COLLECTÉES</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Données obligatoires :</Text>
            {'\n'}• Adresse email (authentification)
            {'\n'}• Nom d'utilisateur ou nom d'affichage
            {'\n'}• Données d'authentification Google (si utilisé)
            {'\n\n'}<Text style={styles.bold}>Données optionnelles :</Text>
            {'\n'}• Photo de profil
            {'\n'}• Numéro de téléphone (pour les échanges)
            {'\n'}• Données de géolocalisation approximative
            {'\n\n'}<Text style={styles.bold}>Données techniques automatiques :</Text>
            {'\n'}• Logs de connexion et d'utilisation
            {'\n'}• Adresse IP et données de navigation
            {'\n'}• Type d'appareil et système d'exploitation
            {'\n'}• Données de performance et erreurs
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. FINALITÉS DU TRAITEMENT</Text>
          <Text style={styles.text}>
            Les données sont utilisées pour :
            {'\n'}• Permettre l'authentification et l'accès au service
            {'\n'}• Faciliter les échanges entre utilisateurs
            {'\n'}• Améliorer la sécurité et prévenir les fraudes
            {'\n'}• Assurer la maintenance technique
            {'\n'}• Respecter les obligations légales
            {'\n\n'}Aucune utilisation commerciale ou publicitaire n'est effectuée.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. BASE LÉGALE</Text>
          <Text style={styles.text}>
            Le traitement repose sur :
            {'\n'}• Votre consentement explicite (article 6.1.a RGPD)
            {'\n'}• L'exécution du contrat d'utilisation (article 6.1.b RGPD)
            {'\n'}• Les intérêts légitimes du responsable (article 6.1.f RGPD)
            {'\n'}• Le respect d'obligations légales (article 6.1.c RGPD)
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. PARTAGE DES DONNÉES</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Vos données ne sont JAMAIS :</Text>
            {'\n'}• Vendues à des tiers
            {'\n'}• Utilisées à des fins publicitaires
            {'\n'}• Partagées avec des partenaires commerciaux
            {'\n\n'}<Text style={styles.bold}>Partage limité avec :</Text>
            {'\n'}• Fournisseurs techniques (Firebase, Google)
            {'\n'}• Autorités judiciaires (si requis légalement)
            {'\n'}• Autres utilisateurs (données de profil public uniquement)
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6. DURÉE DE CONSERVATION</Text>
          <Text style={styles.text}>
            • Données de compte actif : pendant toute la durée d'utilisation
            {'\n'}• Données de compte supprimé : 30 jours maximum
            {'\n'}• Logs techniques : 12 mois maximum
            {'\n'}• Données de sécurité : 24 mois maximum
            {'\n\n'}Suppression automatique en cas d'inactivité prolongée (2 ans).
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>7. VOS DROITS</Text>
          <Text style={styles.text}>
            Conformément au RGPD, vous disposez des droits suivants :
            {'\n\n'}<Text style={styles.bold}>• Droit d'accès :</Text> Obtenir une copie de vos données
            {'\n'}<Text style={styles.bold}>• Droit de rectification :</Text> Corriger des données inexactes
            {'\n'}<Text style={styles.bold}>• Droit d'effacement :</Text> Supprimer vos données
            {'\n'}<Text style={styles.bold}>• Droit de portabilité :</Text> Récupérer vos données
            {'\n'}<Text style={styles.bold}>• Droit d'opposition :</Text> Vous opposer au traitement
            {'\n'}<Text style={styles.bold}>• Droit de limitation :</Text> Restreindre le traitement
            {'\n\n'}Pour exercer ces droits : legal@swapstadium.com
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>8. SÉCURITÉ DES DONNÉES</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Mesures de protection :</Text>
            {'\n'}• Chiffrement des données en transit et au repos
            {'\n'}• Authentification sécurisée
            {'\n'}• Accès restreint aux données
            {'\n'}• Surveillance des accès
            {'\n\n'}<Text style={styles.bold}>AVERTISSEMENT :</Text> Aucun système n'est 100% sécurisé. 
            Le risque zéro n'existe pas. Vous acceptez les risques inhérents 
            au stockage numérique.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>9. TRANSFERTS INTERNATIONAUX</Text>
          <Text style={styles.text}>
            Vos données peuvent être transférées vers des pays hors UE 
            (notamment via Firebase/Google Cloud). Ces transferts sont 
            encadrés par des garanties appropriées ou des décisions 
            d'adéquation de la Commission européenne.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>10. COOKIES ET TRACEURS</Text>
          <Text style={styles.text}>
            L'application utilise des technologies de suivi pour :
            {'\n'}• Maintenir votre session de connexion
            {'\n'}• Améliorer les performances
            {'\n'}• Analyser l'utilisation (données anonymisées)
            {'\n\n'}Vous pouvez désactiver ces fonctionnalités dans les paramètres 
            de votre appareil, mais cela peut affecter le fonctionnement.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>11. MODIFICATIONS</Text>
          <Text style={styles.text}>
            Cette politique peut être modifiée à tout moment. Les modifications 
            importantes vous seront notifiées via l'application. La poursuite 
            de l'utilisation vaut acceptation des modifications.
          </Text>
        </View>

        <View style={styles.warningBox}>
          <Ionicons name="information-circle" size={24} color="#2196F3" />
          <View style={styles.warningContent}>
            <Text style={styles.warningTitle}>Information importante</Text>
            <Text style={styles.warningText}>
              Pour toute réclamation concernant le traitement de vos données, 
              vous pouvez saisir la CNIL (Commission Nationale de l'Informatique 
              et des Libertés) à l'adresse : www.cnil.fr
            </Text>
          </View>
        </View>

        <View style={styles.contact}>
          <Text style={styles.contactTitle}>Contact Protection des Données</Text>
          <Text style={styles.contactText}>
            Email : legal@swapstadium.com
          </Text>
          <Text style={styles.disclaimerText}>
            Réponse sous 30 jours maximum (délai légal)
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
    textAlign: 'center',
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
    backgroundColor: '#E3F2FD',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  warningContent: {
    flex: 1,
    marginLeft: 15,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#1976D2',
    lineHeight: 20,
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

export default PrivacyPolicyScreen;