# EazeeCab

EazeeCab is a fake cab-booking game and demo app. A cab gets booked, a driver is assigned, the cab slowly moves around the city, and riders can chat while waiting. The joke is that the cab is always almost there, but it never becomes a real ride.

This is not a taxi service. It does not dispatch real cabs, process payments, track real GPS location, or arrange real-world rides.

## What It Does

- Lets users book a fictional cab in New York, Bangalore, or Seoul.
- Places up to 4 anonymous riders in the same hidden cab room.
- Shows everyone in the room the same slowly moving cab.
- Lets existing riders accept or reject cab-share requests.
- Assigns anonymous city-flavored rider names from movie/show/pop-culture style name pools.
- Supports English, Korean, and Hindi/Hinglish UI.
- Lets riders chat with each other with safety blocking.
- Lets riders roast the driver, and the driver can roast back.
- Lets users chat with the AI driver through OpenRouter.
- Can log anonymous game/chat telemetry to Firebase Firestore when enabled.

## Safety And Privacy

Do not share real names, phone numbers, exact addresses, payment details, links, emails, handles, or private information in EazeeCab.

The app blocks obvious contact-sharing attempts such as phone numbers, emails, links, social handles, and messaging-app handles. Rider chat is intended for playful, anonymous, in-game conversation only.

Telemetry, when enabled, may include anonymous room/game events, driver chat, rider chat, safety-block attempts, city, language, and selected fake ride details. It does not intentionally collect real GPS, payment data, contacts, or required real names.

EazeeCab is entertainment only. The site is not responsible for real-world meetups, rides, payments, arrangements, or anything users choose to do outside the game.

## Name Disclaimer

The name **EazeeCab** is used for this fun demo/game concept. If the name resembles another company, product, or service name, that resemblance is not intentional. The creator owns the `eazeeswitch` and `eazee.world` domains and is using the `Eazee` naming style for this project.

## Tech Stack

- Vite
- React
- Express
- Socket.IO
- OpenRouter API
- Firebase Firestore telemetry

## Local Development

Install dependencies:

```bash
npm install
```

Create your local env file:

```bash
cp .env.example .env
```

Start the app:

```bash
npm run dev
```

Open:

```bash
http://localhost:5173
```

## Environment Variables

```bash
OPENROUTER_API_KEY=
OPENROUTER_MODEL=openai/gpt-4o-mini
OPENROUTER_SITE_URL=http://localhost:5173

PORT=4000
NODE_ENV=development

TRACK_EVENTS_TO_CONSOLE=false
FIREBASE_TELEMETRY_ENABLED=false
FIREBASE_TELEMETRY_COLLECTION=eazeecab_events
```

## Firebase

The app reads Firebase web config from `firebase.json`.

To enable Firestore telemetry:

1. Enable Firestore Database in Firebase Console.
2. Configure Firestore rules for your telemetry collection.
3. Set:

```bash
FIREBASE_TELEMETRY_ENABLED=true
FIREBASE_TELEMETRY_COLLECTION=eazeecab_events
```

If Firestore is not enabled or rules reject writes, the app still works and telemetry is skipped.

## Railway Deploy

Use Railway as a Node web service.

Build command:

```bash
npm install && npm run build
```

Start command:

```bash
npm start
```

Set Railway environment variables:

```bash
NODE_ENV=production
OPENROUTER_API_KEY=your_openrouter_key
OPENROUTER_MODEL=openai/gpt-4o-mini
OPENROUTER_SITE_URL=https://your-railway-domain.up.railway.app
FIREBASE_TELEMETRY_ENABLED=true
FIREBASE_TELEMETRY_COLLECTION=eazeecab_events
```

Railway provides `PORT` automatically.

## Production Test Locally

```bash
npm run build
npm start
```

Open:

```bash
http://localhost:4000
```
