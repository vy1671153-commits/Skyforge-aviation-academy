# SKYFORGE global guest lobby and leaderboard setup

SKYFORGE's cloud multiplayer layer is optional. The offline academy, hangar and flight simulator remain available without Firebase.

## Hosting

The website is published with GitHub Pages. SKYFORGE does not use Firebase Hosting or Firebase App Hosting. Do not enable either hosting product for this project.

## Configure Firebase guest access and Firestore

Install the Firebase CLI, sign in, and select your project:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
```

1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App (registering the app does not publish or host the website) and copy its Firebase web configuration into `firebase-config.js`.
3. In Authentication -> Sign-in method, enable **Anonymous**. Players join without Google accounts.
4. In Authentication -> Settings -> Authorized domains, add the deployed GitHub Pages host: `vy1671153-commits.github.io`.
5. Create a Firestore database.
6. Deploy the current `firestore.rules`: `firebase deploy --only firestore:rules`.
7. Deploy the leaderboard Cloud Function: `firebase deploy --only functions:verifyFlightAndUpdateLeaderboard`.
8. Serve SKYFORGE over HTTPS and test guest access, global lobby presence, player count, telemetry roster and leaderboard.

Never place Firebase Admin service-account keys in the website. The Admin SDK is used only by deployed Cloud Functions.

## Global multiplayer lobby

The client uses Firebase Anonymous Authentication, so players do not need Google accounts. All players join the same persistent global lobby; there are no room codes. Presence is refreshed periodically and stale entries are excluded from the online count.

The current multiplayer implementation synchronises lobby presence and telemetry. It does **not** render remote aircraft together in a shared 3D world or provide authoritative real-time aircraft simulation. The Join Global & Start Flying action launches the local routine sortie. Full shared-world aircraft rendering remains future work.

## Leaderboard trust model

Clients may submit a bounded flight telemetry record, but cannot write leaderboard documents. The Cloud Function validates basic ranges and derives score/XP on the server. This discourages casual score editing but is not a complete anti-cheat system.

## Costs and security

Firebase Web App configuration is a client identifier, not an Admin secret. Restrict API key usage where possible. Cloud Functions may require the Firebase project to use the Blaze billing plan; check current Firebase pricing before deploying the leaderboard function. The lobby and leaderboard cannot be considered live until the project is configured and deployed by the project owner.

## Feedback and developer review

The dashboard feedback form opens a pre-filled GitHub issue. The player must submit the issue on GitHub; it is not sent as an email. Developer review uses GitHub account permissions. A password embedded in public JavaScript is not a secure access-control mechanism.
