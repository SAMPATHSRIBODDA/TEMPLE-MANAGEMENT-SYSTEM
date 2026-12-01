// Global safe polyfills for Hermes & React Native environments
const defaultLocation = {
  origin: 'https://accounts.google.com',
  pathname: '/',
  href: 'https://accounts.google.com',
  protocol: 'https:',
  host: 'accounts.google.com',
  hostname: 'accounts.google.com',
  port: '',
  search: '',
  hash: '',
};

try {
  const g: any = typeof globalThis !== 'undefined' ? globalThis : {};
  if (typeof g.location === 'undefined' || !g.location?.origin) {
    g.location = defaultLocation;
  }
  if (typeof g.window === 'undefined') {
    g.window = g;
  }
  if (!g.window.location || !g.window.location.origin) {
    g.window.location = defaultLocation;
  }
} catch {
  // Safe ignore
}

import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
