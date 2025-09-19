import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/AppNavigator';

interface GuestPromptProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  showFeatures?: boolean;
  features?: Array<{
    icon: keyof typeof Ionicons.glyphMap;
    text: string;
  }>;
}

const GuestPrompt: React.FC<GuestPromptProps> = ({
  icon = 'person-outline',
  title,
  subtitle,
  showFeatures = false,
  features = []
}) => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const defaultFeatures = [
    { icon: 'ticket' as const, text: 'Publiez vos billets' },
    { icon: 'swap-horizontal' as const, text: 'Échangez avec d\'autres fans' },
    { icon: 'star' as const, text: 'Construisez votre réputation' },
    { icon: 'notifications' as const, text: 'Recevez des notifications' },
  ];

  const displayFeatures = features.length > 0 ? features : defaultFeatures;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name={icon} size={80} color="#ccc" />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      
      {showFeatures && (
        <View style={styles.features}>
          {displayFeatures.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <Ionicons name={feature.icon} size={20} color="#2196F3" />
              <Text style={styles.featureText}>{feature.text}</Text>
            </View>
          ))}
        </View>
      )}
      
      <View style={styles.actions}>
        <TouchableOpacity 
          style={styles.primaryButton} 
          onPress={() => navigation.navigate('Login')}
        >
          <Ionicons name="log-in" size={20} color="white" />
          <Text style={styles.primaryButtonText}>Se connecter</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.secondaryButton} 
          onPress={() => navigation.navigate('Register')}
        >
          <Text style={styles.secondaryButtonText}>Créer un compte</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.tertiaryButton} 
          onPress={() => navigation.navigate('Search')}
        >
          <Text style={styles.tertiaryButtonText}>Continuer en tant qu'invité</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  features: {
    marginBottom: 40,
    width: '100%',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  actions: {
    width: '100%',
    gap: 15,
  },
  primaryButton: {
    backgroundColor: '#2196F3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    minWidth: 200,
    alignSelf: 'center',
  },
  primaryButtonText: {
    color: 'white',
    marginLeft: 8,
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#2196F3',
    padding: 15,
    borderRadius: 10,
    minWidth: 200,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  secondaryButtonText: {
    color: '#2196F3',
    fontSize: 16,
    fontWeight: 'bold',
  },
  tertiaryButton: {
    backgroundColor: 'transparent',
    padding: 10,
    marginTop: 20,
    alignSelf: 'center',
  },
  tertiaryButtonText: {
    color: '#666',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});

export default GuestPrompt;