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

const LegalNoticeScreen = () => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="document" size={60} color="#2196F3" />
          <Text style={styles.title}>Mentions Légales</Text>
          <Text style={styles.lastUpdated}>
            Dernière mise à jour : 17 octobre 2025
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. ÉDITEUR DE L'APPLICATION</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Application :</Text> SwapStadium
            {'\n'}<Text style={styles.bold}>Développeur :</Text> [Votre nom ou société]
            {'\n'}<Text style={styles.bold}>Statut :</Text> Développeur indépendant
            {'\n'}<Text style={styles.bold}>Email de contact :</Text> legal@swapstadium.com
            {'\n'}<Text style={styles.bold}>Pays de développement :</Text> France
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. NATURE DE L'APPLICATION</Text>
          <Text style={styles.text}>
            SwapStadium est une application mobile gratuite destinée à faciliter 
            l'échange de billets de football entre particuliers. Il s'agit d'un 
            service communautaire sans but lucratif.
            {'\n\n'}<Text style={styles.bold}>Type de service :</Text> Plateforme d'échange gratuit
            {'\n'}<Text style={styles.bold}>Public cible :</Text> Fans de football majeurs
            {'\n'}<Text style={styles.bold}>Zone géographique :</Text> France et pays francophones
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. PROPRIÉTÉ INTELLECTUELLE</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Droits d'auteur :</Text>
            {'\n'}• Le code source de l'application est protégé par le droit d'auteur
            {'\n'}• Le design, l'interface et les textes sont la propriété du développeur
            {'\n'}• Le nom "SwapStadium" et le logo sont des marques protégées
            {'\n\n'}<Text style={styles.bold}>Utilisation interdite :</Text>
            {'\n'}• Reproduction, copie ou duplication sans autorisation
            {'\n'}• Rétro-ingénierie ou décompilation
            {'\n'}• Utilisation commerciale des éléments protégés
            {'\n'}• Création d'œuvres dérivées
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. HÉBERGEMENT ET INFRASTRUCTURE</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Services utilisés :</Text>
            {'\n'}• Firebase (Google LLC) - Base de données et authentification
            {'\n'}• Google Cloud Platform - Hébergement
            {'\n'}• Expo - Distribution et services techniques
            {'\n\n'}<Text style={styles.bold}>Localisation des serveurs :</Text>
            Principalement en Europe et États-Unis, conformément aux politiques 
            des fournisseurs de services cloud.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. LIMITATION DE GARANTIE</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>L'APPLICATION EST FOURNIE "EN L'ÉTAT" :</Text>
            {'\n'}• Sans garantie de fonctionnement continu
            {'\n'}• Sans garantie d'absence de bugs ou d'erreurs
            {'\n'}• Sans garantie de compatibilité avec tous les appareils
            {'\n'}• Sans garantie de disponibilité 24h/24
            {'\n\n'}<Text style={styles.bold}>Le développeur ne garantit pas :</Text>
            {'\n'}• La sécurité absolue des données
            {'\n'}• L'exactitude des informations fournies par les utilisateurs
            {'\n'}• La qualité ou l'authenticité des billets échangés
            {'\n'}• La résolution de tous les problèmes techniques
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6. EXCLUSION DE RESPONSABILITÉ</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Le développeur ne peut être tenu responsable :</Text>
            {'\n'}• Des dommages directs ou indirects liés à l'utilisation
            {'\n'}• Des pertes de données ou dysfonctionnements
            {'\n'}• Des actions ou omissions des utilisateurs
            {'\n'}• Des problèmes techniques indépendants de sa volonté
            {'\n'}• Des décisions prises par les utilisateurs
            {'\n\n'}<Text style={styles.bold}>Responsabilité limitée à 0€</Text> conformément 
            aux Conditions Générales d'Utilisation.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>7. CONFORMITÉ LÉGALE</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Réglementation applicable :</Text>
            {'\n'}• RGPD (Règlement Général sur la Protection des Données)
            {'\n'}• Loi Informatique et Libertés
            {'\n'}• Code de la consommation français
            {'\n'}• Directive sur le commerce électronique
            {'\n\n'}<Text style={styles.bold}>Déclaration CNIL :</Text>
            Application mobile conforme aux exigences de protection des données.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>8. MODÉRATION ET CONTRÔLE</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Modération du contenu :</Text>
            {'\n'}• Contrôle a posteriori des publications
            {'\n'}• Suppression du contenu inapproprié
            {'\n'}• Suspension des comptes non conformes
            {'\n\n'}<Text style={styles.bold}>Signalement :</Text>
            Les utilisateurs peuvent signaler du contenu inapproprié via 
            l'application ou par email : report@swapstadium.com
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>9. DROIT APPLICABLE</Text>
          <Text style={styles.text}>
            <Text style={styles.bold}>Juridiction :</Text> Tribunaux français
            {'\n'}<Text style={styles.bold}>Droit applicable :</Text> Droit français
            {'\n'}<Text style={styles.bold}>Langue de référence :</Text> Français
            {'\n\n'}En cas de traduction de ces mentions légales, la version 
            française fait foi en cas de divergence d'interprétation.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>10. ACCESSIBILITÉ</Text>
          <Text style={styles.text}>
            Le développeur s'efforce de rendre l'application accessible au plus 
            grand nombre, mais ne peut garantir une accessibilité parfaite pour 
            tous les types de handicaps. 
            {'\n\n'}Pour toute difficulté d'accessibilité : accessibility@swapstadium.com
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>11. ÉVOLUTION DU SERVICE</Text>
          <Text style={styles.text}>
            Le développeur se réserve le droit de :
            {'\n'}• Modifier les fonctionnalités à tout moment
            {'\n'}• Interrompre le service temporairement ou définitivement
            {'\n'}• Changer les conditions d'utilisation
            {'\n'}• Supprimer ou ajouter des fonctionnalités
            {'\n\n'}Aucun préavis n'est garanti pour les modifications mineures.
          </Text>
        </View>

        <View style={styles.warningBox}>
          <Ionicons name="alert-circle" size={24} color="#FF9800" />
          <View style={styles.warningContent}>
            <Text style={styles.warningTitle}>Notice Importante</Text>
            <Text style={styles.warningText}>
              Cette application est un projet personnel développé sans but lucratif. 
              L'utilisation se fait à vos propres risques. Le développeur ne peut 
              garantir un support technique permanent.
            </Text>
          </View>
        </View>

        <View style={styles.contact}>
          <Text style={styles.contactTitle}>Contact Légal</Text>
          <Text style={styles.contactText}>
            legal@swapstadium.com
          </Text>
          <Text style={styles.disclaimerText}>
            Pour questions juridiques uniquement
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
    backgroundColor: '#FFF8E1',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  warningContent: {
    flex: 1,
    marginLeft: 15,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F57C00',
    marginBottom: 8,
  },
  warningText: {
    fontSize: 14,
    color: '#F57C00',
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

export default LegalNoticeScreen;