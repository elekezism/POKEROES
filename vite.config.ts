// npm run build        -> dist/: the folder build, for shipping (itch.io, a website)
// npm run build:single -> dist-single/index.html: one file with everything
//                         inlined, which every check opens from disk
// npm run build:ios    -> dist-ios/: what the iPhone app in ios/ bundles (no service worker)
// Vitest reads the test block; Playwright has its own config.
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { VitePWA } from 'vite-plugin-pwa';

// The phone build (dist/) is an installable web app that plays offline: a manifest and a
// service worker that stores every built file on first load. The single-file build that the
// checks open from disk has neither. Design: docs/designs/rulebreaker-phone-overhaul.md (round 0).
const pwa = VitePWA({
  registerType: 'autoUpdate',
  injectRegister: 'auto',
  manifest: {
    name: 'POKEROES',
    short_name: 'POKEROES',
    description: 'Throw poker hands at dungeon monsters that break the rules.',
    start_url: './',
    scope: './',
    display: 'fullscreen',
    orientation: 'any',
    background_color: '#15111b',
    theme_color: '#15111b',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: { globPatterns: ['**/*.{js,css,html,png,webmanifest}'] },
});

export default defineConfig(({ mode }) => ({
  // Relative paths, so the build works from any folder: GitHub Pages' /<repo>/ sub-path included.
  base: './',
  // Assets are imported in the code, so Vite hashes them and the single file inlines them.
  // Only the folder build copies the app icons, which the manifest names, from assets/icons/.
  publicDir: mode === 'single' || mode === 'ios' ? false : 'assets/icons',
  plugins: mode === 'single' ? [viteSingleFile()] : mode === 'ios' ? [] : [pwa],
  // The game's page only: other pages in the project (one-shots in prototypes/)
  // are not scanned for packages.
  optimizeDeps: { entries: ['index.html'] },
  build: {
    outDir: mode === 'single' ? 'dist-single' : mode === 'ios' ? 'dist-ios' : 'dist',
    emptyOutDir: true,
    // The website also serves the privacy policy the App Store asks for.
    rolldownOptions: { input: mode === 'single' || mode === 'ios' ? ['index.html'] : ['index.html', 'privacy.html'] },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
}));
