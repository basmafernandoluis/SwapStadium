import { Platform } from 'react-native';

export interface DeviceInfo {
  platform: string;
  version: string;
  userAgent: string;
  redirectUri: string;
  clientId: string;
  deviceId: string;
}

export class AuthDiagnostics {
  
  static async getDeviceInfo(redirectUri: string, clientId: string): Promise<DeviceInfo> {
    let deviceId = 'unknown';
    let userAgent = 'unknown';
    
    try {
      // Tentative d'obtenir des infos device
      if (Platform.OS === 'android') {
        // Pour Android
        deviceId = `android-${Platform.Version}`;
      } else if (Platform.OS === 'ios') {
        deviceId = `ios-${Platform.Version}`;
      }
      
      // User agent si disponible
      if (typeof navigator !== 'undefined' && navigator.userAgent) {
        userAgent = navigator.userAgent;
      }
      
    } catch (error) {
      console.warn('[AuthDiagnostics] Could not get device info:', error);
    }
    
    return {
      platform: Platform.OS,
      version: String(Platform.Version),
      userAgent,
      redirectUri,
      clientId,
      deviceId
    };
  }
  
  static logAuthAttempt(deviceInfo: DeviceInfo, step: string, data?: any) {
    console.log(`🔍 [AUTH-DIAG] Device: ${deviceInfo.deviceId}`);
    console.log(`🔍 [AUTH-DIAG] Platform: ${deviceInfo.platform} ${deviceInfo.version}`);
    console.log(`🔍 [AUTH-DIAG] Step: ${step}`);
    console.log(`🔍 [AUTH-DIAG] RedirectURI: ${deviceInfo.redirectUri}`);
    console.log(`🔍 [AUTH-DIAG] ClientID: ${deviceInfo.clientId.slice(0,20)}...`);
    if (data) {
      console.log(`🔍 [AUTH-DIAG] Data:`, data);
    }
    console.log('🔍 [AUTH-DIAG] ─────────────────────────────────');
  }
  
  static logError(deviceInfo: DeviceInfo, error: any, context: string) {
    console.error(`❌ [AUTH-DIAG] Device: ${deviceInfo.deviceId}`);
    console.error(`❌ [AUTH-DIAG] Context: ${context}`);
    console.error(`❌ [AUTH-DIAG] Error:`, error);
    console.error(`❌ [AUTH-DIAG] RedirectURI: ${deviceInfo.redirectUri}`);
    console.error('❌ [AUTH-DIAG] ═════════════════════════════════');
  }
}

export default AuthDiagnostics;