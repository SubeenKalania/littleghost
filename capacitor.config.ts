import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // The app id is permanent once the game is on Google Play, so it is set once here.
  appId: 'com.subeenkalania.littleghost',
  appName: 'Little Ghost',
  webDir: 'dist',
  backgroundColor: '#070a1f',
  plugins: {
    // Full screen game: hide the status bar and navigation bar on Android and the status bar on iOS.
    // On Android a swipe from the edge shows them briefly.
    SystemBars: {
      hidden: true,
      style: 'DARK',
      // the recommended mode: env(safe-area-inset-*) in index.css then keeps the game clear of camera notches
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
    },
  },
  ios: {
    // no rubber band bounce when a finger drags across the game
    scrollEnabled: false,
    // the page handles notches itself with env(safe-area-inset-*) in index.css
    contentInset: 'never',
  },
  android: {
    // Assets are bundled inside the app, so nothing is ever loaded over plain http
    allowMixedContent: false,
  },
}

export default config
