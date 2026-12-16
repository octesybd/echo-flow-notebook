import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.octesy.echoflow",
  appName: "EchoFlow",
  webDir: "dist",
  backgroundColor: "#0B0D10",
  android: {
    allowMixedContent: false,
    backgroundColor: "#0B0D10",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      launchAutoHide: true,
      backgroundColor: "#0B0D10",
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: "DARK",
      backgroundColor: "#0B0D10",
    },
  },
};

export default config;
