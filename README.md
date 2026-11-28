# Rang (Court Piece)

A four-player, two-team trick-taking card game for mobile, built with React Native (Expo) and Firebase.
You play with a bot partner against two bots, with animated cards, sound, bidding, trophies and a saved match history.

## Team

Project for the course Software Mobile Development.

| Name                 | Roll No  |
| -------------------- | -------- |
| Syed Ijtaba Rizvi    | 23i-0112 |
| Muhammad Qasim Shams | 23i-3044 |

## Features

- Full Rang rules: trump (Rang) chosen after 5 cards, follow-suit, 13 tricks, Court and seven-in-a-row bonuses
- Bidding by every player, with a team bonus for meeting the combined bid
- Bots for the partner and both opponents
- Animated shuffle, deal, play and trick-winner effects, with soft sound effects
- Light / dark / auto theme and configurable gameplay options
- Email and password accounts, or play as a guest
- Match history, win rates, streaks and trophies stored in Firebase

## Project layout

- `rang-app/`: the mobile app (see [rang-app/README.md](rang-app/README.md) for setup and Firebase configuration)
- `rang-game.md`: the game rules and flow the app implements
- `assets/`: the standard 52-card deck (PNG and SVG)

## Quick start

```
cd rang-app
npm install
npx expo start
npm test
```
