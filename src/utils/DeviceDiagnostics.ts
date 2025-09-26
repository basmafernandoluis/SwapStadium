import { Platform } from 'react-native';
import Constants from 'expo-constants';

export class DeviceDiagnostics {
  
  static async getFullDeviceInfo() {
    const info = {
      // Platform info
      platform: Platform.OS,
      platformVersion: Platform.Version,
      
      // Expo Constants
      appOwnership: Constants?.appOwnership,
      experienceUrl: Constants?.experienceUrl,
      linkingUrl: Constants?.linkingUrl,
      
      // Expo config
      expoConfig: (Constants as any)?.expoConfig || {},
      
      // Runtime info
      isDev: __DEV__,
      timestamp: new Date().toISOString(),
    };
    
    return info;
  }
  
  static async logDeviceInfo(prefix = '[DeviceInfo]') {
    try {
      const info = await this.getFullDeviceInfo();
      console.log(`${prefix} Complete device information:`, JSON.stringify(info, null, 2));
      return info;
    } catch (error) {
      console.error(`${prefix} Error getting device info:`, error);
      return null;
    }
  }
  
  static async getAuthEnvironmentInfo() {
    const info = {
      // Environment variables
      googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.substring(0, 20) + '...',
      googleAndroidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.substring(0, 20) + '...',
      googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.substring(0, 20) + '...',
      authDebugProxy: process.env.EXPO_PUBLIC_AUTH_DEBUG_PROXY,
      
      // Runtime info
      isDev: __DEV__,
      
      // Device context
      platform: Platform.OS,
      appOwnership: Constants?.appOwnership,
    };
    
    console.log('[AuthEnvironment] Configuration:', JSON.stringify(info, null, 2));
    return info;
  }
  
  static generateDeviceHash() {
    const hashSource = [
      Platform.OS,
      Platform.Version?.toString(),
      Constants?.appOwnership,
      new Date().getDate().toString(), // Add some randomness for testing
    ].filter(Boolean).join('-');
    
    // Simple hash function
    let hash = 0;
    for (let i = 0; i < hashSource.length; i++) {
      const char = hashSource.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    const deviceHash = Math.abs(hash).toString(16);
    console.log('[DeviceHash] Generated hash:', deviceHash, 'from:', hashSource);
    return deviceHash;
  }
}