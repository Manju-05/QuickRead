import { FirebaseApp, FirebaseOptions, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';

declare global {
  interface Window {
    __firebase_config?: string | FirebaseOptions;
    __initial_auth_token?: string;
    __app_id?: string;
  }
}

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  appId: string;
}

let cachedServices: FirebaseServices | null = null;

function sanitizeAppId(raw: string | undefined): string {
  if (!raw) return 'pulseai';
  // Keep Firestore path segment safe (no slashes)
  const cleaned = raw.trim().replace(/[^\w.-]+/g, '-');
  return cleaned || 'pulseai';
}

export function resolveAppId(): string {
  if (typeof window !== 'undefined' && typeof window.__app_id === 'string') {
    return sanitizeAppId(window.__app_id);
  }
  return sanitizeAppId(process.env.NEXT_PUBLIC_FIREBASE_APP_ID_SCOPE);
}

export function resolveInitialAuthToken(): string | null {
  if (
    typeof window !== 'undefined' &&
    typeof window.__initial_auth_token === 'string' &&
    window.__initial_auth_token.trim().length > 0
  ) {
    return window.__initial_auth_token.trim();
  }
  const envToken = process.env.NEXT_PUBLIC_INITIAL_AUTH_TOKEN?.trim();
  return envToken ? envToken : null;
}

export function resolveFirebaseConfig(): FirebaseOptions | null {
  // 1. Check host-injected runtime config (e.g., sandbox / preview wrappers)
  if (typeof window !== 'undefined' && window.__firebase_config) {
    try {
      const parsed =
        typeof window.__firebase_config === 'string'
          ? (JSON.parse(window.__firebase_config) as FirebaseOptions)
          : window.__firebase_config;
      if (parsed?.apiKey && parsed?.projectId) {
        return parsed;
      }
    } catch {
      // Fall through to env vars
    }
  }

  // 2. Standard Next.js public env vars
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) {
    return null;
  }

  return {
    apiKey,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
}

export function isFirebaseConfigured(): boolean {
  return resolveFirebaseConfig() !== null;
}

/**
 * Lazily initializes Firebase App, Auth, and Cloud Firestore on the client.
 * Returns null if no Firebase configuration is present (enabling clean local preview).
 */
export function getFirebaseServices(): FirebaseServices | null {
  if (typeof window === 'undefined') return null;
  if (cachedServices) return cachedServices;

  const config = resolveFirebaseConfig();
  if (!config) return null;

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const appId = resolveAppId();

  cachedServices = { app, auth, db, appId };
  return cachedServices;
}
