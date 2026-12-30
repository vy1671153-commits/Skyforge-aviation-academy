# Google sign-in, multiplayer and leaderboard setup

SKYFORGE's cloud layer is optional. The original offline game remains available without a Firebase project.

## Configure Google sign-in and Firestore

Install the Firebase CLI, sign in, and select your project before deployment:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
```

1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App and copy its Firebase web configuration into `firebase-config.js`.
3. In Authentication -> Sign-in method, enable Google.
4. In Authentication -> Settings -> Authorized domains, add your deployed GitHub Pages host (for this repository: `vy1671153-commits.github.io`).
5. Create a Firestore database.
6. Deploy `firestore.rules` using Firebase CLI.
7. Deploy Cloud Functions from the `functions/` directory using Firebase CLI.
8. Serve SKYFORGE over HTTPS and test Google sign-in, create/join room, live roster and leaderboard.

Never place Firebase Admin service-account keys in the website. The Admin SDK is used only by deployed Cloud Functions.

## Multiplayer scope

Authenticated users can create/join six-character rooms. Each pilot publishes presence and current flight telemetry; other room members see live updates. This is a shared live squadron room and telemetry board, not yet synchronized aircraft movement in a common 3D world. Full shared-world aircraft rendering, voice chat and authoritative server simulation remain future work.

## Leaderboard trust model

Clients may submit a bounded flight telemetry record, but cannot write leaderboard documents. The Cloud Function validates basic ranges and derives score/XP on the server. This discourages casual score editing but is not a complete anti-cheat system; robust anti-cheat needs server-authoritative simulation.

## Credentials and deployment

The Firebase web config is a client identifier, not an Admin secret, but restrict API key usage in Google Cloud. Cloud Functions require a Firebase project with billing enabled for the relevant plan. The live cloud features cannot be verified until the project is configured and deployed by the project owner.
