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

## Screenshots

Frames captured from a screen recording of the running game (dark theme).

**Demo video (3 min, 1080p):** [Screenshots/rang-demo.mp4](Screenshots/rang-demo.mp4)

| | | | |
| :---: | :---: | :---: | :---: |
| <img src="Screenshots/frames/01-login.png" width="180"> | <img src="Screenshots/frames/02-home.png" width="180"> | <img src="Screenshots/frames/03-how-to-play.png" width="180"> | <img src="Screenshots/frames/04-settings.png" width="180"> |
| Login | Home | How to play | Settings and gameplay options |
| <img src="Screenshots/frames/05-profile.png" width="180"> | <img src="Screenshots/frames/06-dealing.png" width="180"> | <img src="Screenshots/frames/07-bidding.png" width="180"> | <img src="Screenshots/frames/08-your-turn.png" width="180"> |
| Profile and stats | Shuffle and deal | Bidding | Your turn |
| <img src="Screenshots/frames/09-trick-won.png" width="180"> | <img src="Screenshots/frames/10-trick-played.png" width="180"> | <img src="Screenshots/frames/11-trump-trick-won.png" width="180"> | <img src="Screenshots/frames/12-round-result.png" width="180"> |
| Trick won | Mid-trick play | Trump trick won | Round result |

## Project layout

- `rang-app/`: the mobile app (see [rang-app/README.md](rang-app/README.md) for setup and Firebase configuration)
- `assets/`: the standard 52-card deck (PNG and SVG)

## Quick start

```
cd rang-app
npm install
npx expo start
npm test
```
