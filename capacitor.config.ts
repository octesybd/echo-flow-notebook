import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.octesy.echoflow',
  appName: 'EchoFlow',
  webDir: 'dist',
  backgroundColor: '#0B0D10',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      launchAutoHide: true,
      backgroundColor: '#0B0D10',
      showSpinner: false,
      androidScaleType: 'CENTER_CENTER',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B0D10',
      overlaysWebView: false,
    },
  },
};

export default config;