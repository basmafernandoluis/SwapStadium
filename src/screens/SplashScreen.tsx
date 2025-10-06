import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions
} from 'react-native';
import SwapStadiumLogo from '../components/SwapStadiumLogo';
import { colors } from '../theme';

interface SplashScreenProps {
  onAnimationFinish?: () => void;
}

const { width, height } = Dimensions.get('window');

const SplashScreen: React.FC<SplashScreenProps> = ({ onAnimationFinish }) => {
  const fadeAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(0.3);
  const textOpacity = new Animated.Value(0);

  useEffect(() => {
    // Animation séquentielle
    Animated.sequence([
      // Apparition du logo avec zoom
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
      ]),
      // Apparition du texte
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      // Pause
      Animated.delay(1000),
    ]).start(() => {
      // Animation terminée
      if (onAnimationFinish) {
        onAnimationFinish();
      }
    });
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <SwapStadiumLogo size={120} color={colors.primary} />
        </Animated.View>

        <Animated.View
          style={[
            styles.textContainer,
            { opacity: textOpacity },
          ]}
        >
          <Text style={styles.appName}>SwapStadium</Text>
          <Text style={styles.tagline}>Échangez vos billets de football</Text>
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.footer,
          { opacity: textOpacity },
        ]}
      >
        <Text style={styles.version}>Version 1.0.0</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 40,
  },
  textContainer: {
    alignItems: 'center',
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  version: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});

export default SplashScreen;