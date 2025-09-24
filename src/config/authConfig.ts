export const googleConfig = {
  expoClientId: process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID || '',
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '',
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '',
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
};

export const hasNativeGoogleConfig = () => {
  return Boolean(googleConfig.expoClientId || googleConfig.iosClientId || googleConfig.androidClientId);
};

export const logGoogleConfig = () => {
  try {
    const mask = (v: string) => (v ? v.replace(/^(.{6}).+(.{8})$/,'$1…$2') : '');
    console.log('[AuthConfig] Google config:', {
      expoClientId: mask(googleConfig.expoClientId),
      iosClientId: mask(googleConfig.iosClientId),
      androidClientId: mask(googleConfig.androidClientId),
      webClientId: mask(googleConfig.webClientId),
    });
  } catch {}
};