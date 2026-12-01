import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.nabeelnaseraldeen.maydan',
  appName: 'ميدان',
  webDir: 'dist',
  android: {
    // Room codes and names only; nothing sensitive is logged.
    loggingBehavior: 'none',
  },
};

export default config;
