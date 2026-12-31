import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.quickread.mobile',
  appName: 'QuickRead',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#050507',
    allowMixedContent: false,
  },
};

export default config;
