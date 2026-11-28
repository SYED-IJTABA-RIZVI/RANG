# Rang (Court Piece)

Four-player partnership trick-taking card game for mobile (Expo + React Native, JavaScript). You sit at the bottom with a bot partner opposite; two bots play against you. Rules: see `../rang-game.md`.

## Run
```
npm install
npx expo start        # scan with Expo Go, or press a / i / w
npm test              # engine tests (rules, scoring, 2000 simulated rounds, full matches)
```

## Firebase (accounts + match history)
1. Create a Firebase project; enable **Authentication > Email/Password** and **Anonymous** (guest), and create a **Firestore** database.
2. Copy `.env.example` to `.env` and fill in the web-app config values.
3. Deploy `firestore.rules` (users can only read/write their own matches).

Without keys the app still works: "Play as guest" stores history on the device only.

## Layout
- `src/engine` pure game rules/state (no React) · `src/ai` bots · `src/store` zustand stores
- `src/ui` cards, hand (tap/drag to play), table, effects · `src/app` expo-router screens
- Cards: `assets/cards/*.png` (from the supplied deck); card back is drawn in code.
- Settings: match target, normal/early/court points, Hidden Rang.
