import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase/app';
import { addDoc, collection, getFirestore, serverTimestamp } from 'firebase/firestore/lite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const firebaseConfigPath = path.join(__dirname, '..', 'firebase.json');
const telemetryCollection = process.env.FIREBASE_TELEMETRY_COLLECTION || 'eazeecab_events';

let firestore = null;
let firebaseInitAttempted = false;
let firebaseWritesDisabled = false;

export function trackEvent(eventName, payload = {}) {
  const event = sanitizeEvent({
    event: eventName,
    at: new Date().toISOString(),
    ...payload
  });

  if (process.env.TRACK_EVENTS_TO_CONSOLE === 'true') {
    console.log(JSON.stringify(event));
  }

  if (process.env.FIREBASE_TELEMETRY_ENABLED !== 'true' || firebaseWritesDisabled) return;

  writeFirebaseEvent(event).catch((error) => {
    console.warn(`[telemetry] Firebase write skipped: ${error.message}`);
    firebaseWritesDisabled = true;
  });
}

async function writeFirebaseEvent(event) {
  const db = getTelemetryFirestore();
  if (!db) return;

  await addDoc(collection(db, telemetryCollection), {
    ...event,
    createdAt: serverTimestamp()
  });
}

function getTelemetryFirestore() {
  if (firestore || firebaseInitAttempted) return firestore;
  firebaseInitAttempted = true;

  const config = readFirebaseConfig();
  if (!config?.projectId || !config?.apiKey) {
    console.warn('[telemetry] firebase.json does not look like a Firebase web config.');
    return null;
  }

  const app = getApps().length ? getApps()[0] : initializeApp(config);
  firestore = getFirestore(app);
  return firestore;
}

function readFirebaseConfig() {
  try {
    return JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
  } catch (error) {
    console.warn(`[telemetry] Could not read firebase.json: ${error.message}`);
    return null;
  }
}

function sanitizeEvent(value) {
  if (Array.isArray(value)) return value.map(sanitizeEvent);
  if (!value || typeof value !== 'object') return sanitizePrimitive(value);

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entryValue]) => entryValue !== undefined)
      .map(([key, entryValue]) => [key, sanitizeEvent(entryValue)])
  );
}

function sanitizePrimitive(value) {
  if (typeof value === 'string') return value.slice(0, 500);
  if (typeof value === 'number' || typeof value === 'boolean' || value === null) return value;
  return String(value).slice(0, 500);
}
