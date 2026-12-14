import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'de.signifikation.app',
  appName: 'Signifikation',
  webDir: 'dist',
  plugins: {
    PushNotifications: {
      // Ohne 'badge': Kommt die Erinnerung bei offener App, bliebe die 1 am
      // Icon stehen, bis die App das nächste Mal aktiv wird (der Badge-Reset
      // liegt in SceneDelegate.sceneDidBecomeActive).
      presentationOptions: ['sound', 'alert'],
    },
  },
  ios: {
    contentInset: 'never',
    backgroundColor: '#faf9f7',
  },
  android: {
    backgroundColor: '#faf9f7',
    allowMixedContent: false,
  },
};

export default config;
