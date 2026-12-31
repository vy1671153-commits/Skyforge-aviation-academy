# SKYFORGE cloud multiplayer setup

SKYFORGE's cloud layer is optional. The offline academy, hangar and flight simulator remain available without Firebase. Firebase is used for anonymous guest identity, the shared pilot lobby, synchronized aircraft positions, multiplayer health and combat events, and the leaderboard. Firebase Hosting is not used; the site is deployed with GitHub Pages.

## Configure Firebase guest access and Firestore

Install the Firebase CLI, sign in, and select your project:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
```

1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App and copy its Firebase web configuration into `firebase-config.js`.
3. In Authentication -> Sign-in method, enable **Anonymous**.
4. In Authentication -> Settings -> Authorized domains, add `vy1671153-commits.github.io`.
5. Create a Firestore database.
6. Publish the repository's current security rules: `firebase deploy --only firestore:rules`.
7. Deploy the leaderboard Cloud Function: `firebase deploy --only functions:verifyFlightAndUpdateLeaderboard`.
8. Test anonymous guest access, lobby presence, remote aircraft, and leaderboard behaviour over HTTPS.

Never place Firebase Admin service-account keys in the website. The Admin SDK is used only by deployed Cloud Functions.

## Shared 3D global lobby

All players join the same global lobby; there are no room codes. Firebase Anonymous Authentication identifies each guest. Presence and bounded aircraft pose data are synchronized through Firestore. The game renders remote pilot aircraft in the local 3D scene and expires stale remote positions. Each player is assigned a free spawn slot around the training area and starts airborne at approximately 1,200 m game altitude. Players are separated by several hundred metres. Position, health, score, gun/missile events and match results synchronize through Firestore. Multiplayer displays each player's health and score only while in the multiplayer flight mode. Gun hits inflict 12 damage; missile hits inflict 45 damage. At zero health, the defeated player's score resets to zero and the attacker receives one point; the defeated aircraft respawns after five seconds. Firestore rules validate the shape and numeric bounds of multiplayer data.

This is an arcade-style shared visual combat world, not an authoritative multiplayer flight server. Clients still simulate their own aircraft and hit validation locally; network latency, client manipulation, and differing frame rates can cause discrepancies or score manipulation. It is not a secure competitive anti-cheat system and must not be treated as real-time operational aviation software.

## Leaderboard trust model

Clients submit bounded telemetry records, but cannot write leaderboard documents. The Cloud Function validates basic ranges and derives score/XP on the server. This discourages casual score editing but is not a complete anti-cheat system.

## Credentials and deployment

The Firebase web config is a client identifier, not an Admin secret. Restrict API key usage in Google Cloud. Cloud Functions may require a Firebase project on the Blaze billing plan. Live cloud behaviour cannot be verified until the project is configured and deployed by the project owner.

## Feedback and developer review

The dashboard feedback form opens a pre-filled GitHub issue. The player must submit the issue on GitHub; it is not sent as an email. Developer review uses GitHub account permissions. A password embedded in public JavaScript is not a secure access-control mechanism.
