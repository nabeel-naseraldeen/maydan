# Proposal

## Why

There is no simple, free Arabic trivia game that two friends in different places can play together on any phone. ميدان (Maydan) fills that gap: an original, head-to-head Arabic quiz on a category board, playable as an Android APK or as an installable web app (PWA) on iPhone and desktop, built and hosted entirely on GitHub.

## What Changes

- New two-player online trivia game ميدان with a category board (200 / 400 / 600 point tiles), alternating turns, a steal chance on wrong answers, and one-use lifelines.
- Multiple-choice questions (four options, one correct) scored automatically, so no judging is needed between remote players.
- Private rooms joined by a short room code; game state survives a dropped connection so players can rejoin and continue.
- An Arabic-first, right-to-left interface with bundled Arabic fonts and Arabic-Indic digits by default.
- A question bank kept as data in the repository, where every question carries a source reference and a verified flag; only verified questions ship.
- Delivery as a PWA hosted on GitHub Pages and as a signed Android APK attached to GitHub Releases, both produced by GitHub Actions.
- Out of scope for this change: matchmaking with strangers, user accounts, leaderboards, Google Play / App Store publishing, typed answers, host (third-person) mode, in-game chat or voice.

## Capabilities

### New Capabilities
- `game-session`: the rules of a match: board setup, turn order, answering, stealing, lifelines, scoring and the end of the game.
- `online-rooms`: creating and joining rooms by code, keeping both players in sync, and resuming after a disconnect.
- `question-bank`: the question data contract, verification rules, and how questions are chosen for a board without repeats.
- `arabic-ui`: right-to-left layout, Arabic typography, digit style, and touch-friendly presentation on phones and desktop.
- `pwa`: installing and launching the game as a web app, including offline loading of the app shell and iOS install guidance.
- `android-release`: producing a signed, installable Android APK from the repository and publishing it on GitHub Releases.

### Modified Capabilities
<!-- None: this is the first change in the project. -->

## Impact

- New repository `nabeel-naseraldeen/maydan` (public, required for free GitHub Pages); all code, content and builds live there.
- New external dependency: a Supabase project (free tier) for realtime messaging and room state. Its URL and publishable key are supplied to builds through GitHub Actions secrets.
- New GitHub Actions workflows for checks, Pages deployment and APK release; an Android signing keystore stored as a GitHub secret.
- Because the repository is public, the question bank and answers are publicly readable. Accepted for a friends-only game.
