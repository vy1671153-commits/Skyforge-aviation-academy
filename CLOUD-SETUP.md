# SKYFORGE global guest lobby, leaderboard and AI instructor setup

SKYFORGE's cloud layer is optional. The offline academy, hangar and flight simulator remain available without Firebase.

## Configure Firebase guest access and Firestore

Install the Firebase CLI, sign in, and select your project:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
```

1. Create a Firebase project at https://console.firebase.google.com/.
2. Add a Web App and copy its Firebase web configuration into `firebase-config.js`.
3. In Authentication -> Sign-in method, enable **Anonymous**. Google sign-in is not used by the current SKYFORGE client.
4. In Authentication -> Settings -> Authorized domains, add the deployed GitHub Pages host: `vy1671153-commits.github.io`.
5. Create a Firestore database.
6. Deploy the current `firestore.rules`:
   `firebase deploy --only firestore:rules`
7. Deploy Cloud Functions:
   `firebase deploy --only functions`
8. Serve SKYFORGE over HTTPS and test guest access, the global lobby, player count, telemetry roster and leaderboard.

Never place Firebase Admin service-account keys in the website. The Admin SDK is used only by deployed Cloud Functions.

## Global multiplayer lobby

The client uses Firebase Anonymous Authentication, so players do not need Google accounts. All players join the same persistent global lobby; there are no room codes. Presence is refreshed periodically and stale entries are excluded from the online count.

The current multiplayer implementation synchronises lobby presence and telemetry. It does **not** yet render remote aircraft together in a shared 3D world or provide authoritative real-time aircraft simulation. The Join Global & Start Flying action launches the local routine sortie after joining the lobby. Full shared-world aircraft rendering remains future work.

## Leaderboard trust model

Clients may submit a bounded flight telemetry record, but cannot write leaderboard documents. The Cloud Function validates basic ranges and derives score/XP on the server. This discourages casual score editing but is not a complete anti-cheat system.

## Credentials and deployment

The Firebase web config is a client identifier, not an Admin secret, but restrict API key usage in Google Cloud. Cloud Functions may require a Firebase project on the Blaze billing plan. The live cloud features cannot be verified until the project is configured and deployed by the project owner.

## Enable the live AI aviation instructor

The instructor calls the OpenAI Responses API only from a Firebase Cloud Function. The OpenAI key is never placed in browser JavaScript.

1. Create an OpenAI API key in the OpenAI API platform and keep it private.
2. Store it as a Firebase Secret:
   `firebase functions:secrets:set OPENAI_API_KEY`
3. Deploy the callable tutor and leaderboard function:
   `firebase deploy --only functions:skyforgeTutor,functions:verifyFlightAndUpdateLeaderboard`
4. Join the global lobby as a guest, open Smart Instructor, and ask a question.

The callable requires Firebase Authentication (anonymous guest accounts are supported), limits each account to 12 tutor calls per minute, and sends a bounded recent conversation to the Responses API. The configured server model is `gpt-6.3-astra`. OpenAI API usage is billed separately from a ChatGPT subscription. The AI instructor remains unavailable until the secret is configured and the function is deployed.

## Feedback and developer review

The dashboard feedback form opens a pre-filled GitHub issue. The player must submit the issue on GitHub; it is not sent as an email. Developer review uses GitHub account permissions. A password embedded in public JavaScript, including `1234`, is not a secure access-control mechanism.
