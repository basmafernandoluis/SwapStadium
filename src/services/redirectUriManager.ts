export class RedirectUriManager {
  
  static getRedirectUriOptions(clientId: string): string[] {
    const clientIdWithoutDomain = clientId?.split('.')[0];
    
    return [
      // Option 1: Google standard (officiel)
      `com.googleusercontent.apps.${clientIdWithoutDomain}:/oauth2redirect/google`,
      
      // Option 2: App custom scheme
      `swapstadium://oauth/google`,
      
      // Option 3: Package name scheme
      `com.swapstadium.app://oauth/google`,
      
      // Option 4: Google alternative format
      `com.googleusercontent.apps.${clientIdWithoutDomain}://oauth`,
      
      // Option 5: Simple app scheme
      `swapstadium://auth`,
    ];
  }
  
  static async testRedirectUri(uri: string, clientId: string): Promise<boolean> {
    try {
      console.log(`🧪 [REDIRECT-TEST] Testing: ${uri}`);
      
      // Simulate a test by trying to create a request
      const { AuthRequest, ResponseType } = await import('expo-auth-session');
      
      const testRequest = new AuthRequest({
        clientId,
        redirectUri: uri,
        responseType: ResponseType.Code,
        scopes: ['openid'],
        usePKCE: true,
      });
      
      // If we can create the request, the URI format is likely valid
      console.log(`✅ [REDIRECT-TEST] URI format valid: ${uri}`);
      return true;
      
    } catch (error) {
      console.log(`❌ [REDIRECT-TEST] URI format invalid: ${uri}`, (error as any)?.message);
      return false;
    }
  }
  
  static async findBestRedirectUri(clientId: string): Promise<string> {
    const options = this.getRedirectUriOptions(clientId);
    
    console.log(`🔍 [REDIRECT-FINDER] Testing ${options.length} redirect URI options...`);
    
    for (const uri of options) {
      const isValid = await this.testRedirectUri(uri, clientId);
      if (isValid) {
        console.log(`🎯 [REDIRECT-FINDER] Selected: ${uri}`);
        return uri;
      }
    }
    
    // Fallback to the first option if none work
    const fallback = options[0];
    console.log(`⚠️ [REDIRECT-FINDER] No valid URI found, using fallback: ${fallback}`);
    return fallback;
  }
}

export default RedirectUriManager;