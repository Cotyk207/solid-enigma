import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Capacitor упаковывает собранный веб-слой (Vite → один HTML) в нативное
 * Android-приложение. Стек один на весь проект: React + TypeScript + Capacitor.
 */
const config: CapacitorConfig = {
  appId: 'com.enigma.saltash',
  appName: 'Соль и пепел',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0d0c0b',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
