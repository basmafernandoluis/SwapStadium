import React from 'react';
import { View, Image, StyleSheet } from 'react-native';

interface SwapStadiumLogoProps {
  size?: number;
  style?: any;
  color?: string;
}

const SwapStadiumLogo: React.FC<SwapStadiumLogoProps> = ({ 
  size = 100,
  style,
  color = '#6B9BD2'
}) => {
  return (
    <View style={[styles.container, style]}>
      <Image
        source={require('../../assets/Myicone.png')}
        style={[
          styles.logoImage,
          { 
            width: size, 
            height: size 
          }
        ]}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    // L'image sera redimensionnée selon les props
  },
});

export default SwapStadiumLogo;